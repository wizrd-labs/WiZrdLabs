import { randomUUID } from "node:crypto";
import { createClient as createCookieClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import {
  maxReviewPhotoBytes,
  maxReviewPhotos,
  getReviewPhotoExtension,
  parseReviewBody,
  parseReviewLinks,
} from "@/lib/review-validation";

const reviewPhotoBucket = "customer-review-photos";
const maxRequestBodyBytes = maxReviewPhotos * maxReviewPhotoBytes + 1024 * 1024;
const reviewColumns =
  "id, author_name, body, links, photo_paths, created_at" as const;

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

async function removeUploadedPhotos(
  client: ReturnType<typeof createServiceRoleClient>,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) {
    return;
  }

  try {
    const { error } = await client.storage
      .from(reviewPhotoBucket)
      .remove(paths);
    if (error) {
      console.error(
        "Uploaded review photos could not be cleaned up.",
        error.message,
      );
    }
  } catch (error) {
    console.error(
      "Uploaded review photos could not be cleaned up.",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return errorResponse(403, "Review submissions must come from this site.");
      }
    } catch {
      return errorResponse(403, "Review submissions must come from this site.");
    }
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBodyBytes) {
    return errorResponse(413, "Review submissions cannot exceed 21 MB.");
  }

  const customerClient = await createCookieClient();
  if (!customerClient) {
    return errorResponse(500, "Supabase server configuration is unavailable.");
  }

  const {
    data: { user },
    error: authError,
  } = await customerClient.auth.getUser();
  if (authError || !user) {
    return errorResponse(401, "A valid customer session is required.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse(400, "The review submission must be valid form data.");
  }

  const body = parseReviewBody(formData.get("review"));
  if (!body.ok) {
    return errorResponse(400, body.message);
  }

  let rawLinks: unknown;
  try {
    rawLinks = JSON.parse(String(formData.get("links") ?? "[]"));
  } catch {
    return errorResponse(400, "Review links must be valid JSON.");
  }
  const links = parseReviewLinks(rawLinks);
  if (!links.ok) {
    return errorResponse(400, links.message);
  }

  const submittedPhotos = formData.getAll("photos");
  const photos: { file: File; extension: string }[] = [];
  for (const photo of submittedPhotos) {
    if (!(photo instanceof File)) {
      return errorResponse(400, "Review photos must be uploaded as image files.");
    }
    const extension = getReviewPhotoExtension(photo.type);
    if (
      photo.size === 0 ||
      photo.size > maxReviewPhotoBytes ||
      !extension
    ) {
      return errorResponse(
        400,
        "Choose JPEG, PNG, or WebP images that are 5 MB or smaller each.",
      );
    }
    photos.push({ file: photo, extension });
  }
  if (photos.length > maxReviewPhotos) {
    return errorResponse(400, `Add up to ${maxReviewPhotos} photos.`);
  }

  const { data: profile, error: profileError } = await customerClient
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    return errorResponse(500, "Your profile name could not be loaded.");
  }

  const metadataDisplayName =
    typeof user.user_metadata.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "";
  const authorName =
    profile?.display_name?.trim() ||
    metadataDisplayName ||
    user.email?.split("@")[0]?.trim() ||
    "WiZrd Labs customer";
  if (authorName.length > 80 || authorName.includes("\0")) {
    return errorResponse(
      400,
      "Your profile name contains unsupported characters or is too long to publish.",
    );
  }

  const uploadedPaths: string[] = [];
  let serviceClient: ReturnType<typeof createServiceRoleClient> | null = null;
  try {
    serviceClient = createServiceRoleClient();
    for (const { file: photo, extension } of photos) {
      const path = `${randomUUID()}.${extension}`;
      const { error: uploadError } = await serviceClient.storage
        .from(reviewPhotoBucket)
        .upload(path, photo, {
          cacheControl: "31536000",
          contentType: photo.type,
          upsert: false,
        });

      if (uploadError) {
        await removeUploadedPhotos(serviceClient, uploadedPaths);
        return errorResponse(500, "A review photo could not be saved.");
      }
      uploadedPaths.push(path);
    }

    const { data: review, error: insertError } = await serviceClient
      .from("customer_reviews")
      .insert({
        author_name: authorName,
        body: body.value,
        customer_id: user.id,
        links: links.value,
        photo_paths: uploadedPaths,
      })
      .select(reviewColumns)
      .single();

    if (insertError || !review) {
      await removeUploadedPhotos(serviceClient, uploadedPaths);
      return errorResponse(500, "Your review could not be published.");
    }

    return Response.json({ review }, { status: 201 });
  } catch (error) {
    if (serviceClient) {
      await removeUploadedPhotos(serviceClient, uploadedPaths);
    }
    console.error(
      "Review submission failed.",
      error instanceof Error ? error.message : error,
    );
    return errorResponse(500, "Your review could not be published. Please try again.");
  }
}

const pageSize = 12;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestampPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const before = url.searchParams.get("before");
  const beforeId = url.searchParams.get("id");
  if (
    (before === null) !== (beforeId === null) ||
    (before !== null &&
      (!timestampPattern.test(before) ||
        Number.isNaN(Date.parse(before)) ||
        before.length > 40 ||
        !beforeId ||
        !uuidPattern.test(beforeId)))
  ) {
    return errorResponse(400, "The review page cursor is invalid.");
  }

  const client = await createCookieClient();
  if (!client) {
    return errorResponse(500, "Supabase server configuration is unavailable.");
  }

  let query = client
    .from("customer_reviews")
    .select(reviewColumns)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(pageSize + 1);
  if (before && beforeId) {
    query = query.or(
      `created_at.lt.${before},and(created_at.eq.${before},id.lt.${beforeId})`,
    );
  }

  const { data, error } = await query;
  if (error) {
    console.error("Public reviews could not be loaded.", error.message);
    return errorResponse(500, "Reviews could not be loaded. Please try again.");
  }

  return Response.json({
    hasMore: data.length > pageSize,
    reviews: data.slice(0, pageSize),
  });
}
