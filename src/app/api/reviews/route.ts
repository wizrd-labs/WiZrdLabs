import { randomUUID } from "node:crypto";
import { createClient as createCookieClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import {
  maxReviewPhotoBytes,
  maxReviewPhotos,
  parseReviewBody,
  parseReviewLinks,
  parseReviewProjectId,
} from "@/lib/review-validation";
import {
  normalizeReviewPhoto,
  type NormalizedReviewPhoto,
} from "@/lib/review-image-validation";

const reviewPhotoBucket = "customer-review-photos";
const maxRequestBodyBytes = maxReviewPhotos * maxReviewPhotoBytes + 1024 * 1024;
const pageSize = 12;
const signedPhotoLifetimeSeconds = 5 * 60;
const reviewColumns =
  "id, author_name, body, links, photo_paths, created_at" as const;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestampPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readFormDataWithinLimit(
  request: Request,
): Promise<
  | { ok: true; formData: FormData }
  | { ok: false; status: 400 | 413 }
> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBodyBytes) {
    return { ok: false, status: 413 };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, status: 400 };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > maxRequestBodyBytes) {
        await reader.cancel();
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const formData = await new Response(body, {
      headers: {
        "content-type": request.headers.get("content-type") ?? "",
      },
    }).formData();
    return { ok: true, formData };
  } catch {
    return { ok: false, status: 400 };
  }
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
      console.error("Uploaded review photos could not be cleaned up.");
    }
  } catch {
    console.error("Uploaded review photos could not be cleaned up.");
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return errorResponse(403, "Review submissions must come from this site.");
  }

  const customerClient = await createCookieClient();
  if (!customerClient) {
    return errorResponse(500, "Supabase server configuration is unavailable.");
  }

  const {
    data: { user },
    error: authError,
  } = await customerClient.auth.getUser();
  if (authError || !user || user.is_anonymous) {
    return errorResponse(401, "A signed-in customer session is required.");
  }

  const parsedForm = await readFormDataWithinLimit(request);
  if (!parsedForm.ok) {
    return parsedForm.status === 413
      ? errorResponse(413, "Review submissions cannot exceed 21 MiB.")
      : errorResponse(400, "The review submission must be valid form data.");
  }

  const { formData } = parsedForm;
  const projectId = parseReviewProjectId(formData.get("project_id"));
  if (!projectId.ok) {
    return errorResponse(400, projectId.message);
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
  if (submittedPhotos.length > maxReviewPhotos) {
    return errorResponse(400, `Add up to ${maxReviewPhotos} photos.`);
  }
  const photoFiles: File[] = [];
  for (const photo of submittedPhotos) {
    if (!(photo instanceof File)) {
      return errorResponse(400, "Review photos must be uploaded as image files.");
    }
    if (
      photo.size === 0 ||
      photo.size > maxReviewPhotoBytes ||
      !["image/jpeg", "image/png", "image/webp"].includes(photo.type)
    ) {
      return errorResponse(
        400,
        "Choose JPEG, PNG, or WebP images that are 5 MiB or smaller each.",
      );
    }
    photoFiles.push(photo);
  }

  const { data: project, error: projectError } = await customerClient
    .from("projects")
    .select("id")
    .eq("id", projectId.value)
    .eq("customer_id", user.id)
    .eq("status", "completed")
    .maybeSingle();
  if (projectError) {
    return errorResponse(500, "Your completed project could not be verified.");
  }
  if (!project) {
    return errorResponse(
      400,
      "Choose one of your completed projects to submit a review.",
    );
  }

  let serviceClient: ReturnType<typeof createServiceRoleClient>;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return errorResponse(500, "Review submissions are unavailable right now.");
  }

  const { data: existingReview, error: existingReviewError } = await serviceClient
    .from("customer_reviews")
    .select("id")
    .eq("project_id", projectId.value)
    .maybeSingle();
  if (existingReviewError) {
    return errorResponse(500, "Your project review status could not be checked.");
  }
  if (existingReview) {
    return errorResponse(
      409,
      "A review has already been submitted for this project.",
    );
  }

  const normalizedPhotos: NormalizedReviewPhoto[] = [];
  for (const photo of photoFiles) {
    let normalized: NormalizedReviewPhoto | null;
    try {
      normalized = await normalizeReviewPhoto(photo);
    } catch {
      console.error("Review photo verification failed unexpectedly.");
      return errorResponse(500, "Review photos could not be verified right now.");
    }
    if (!normalized) {
      return errorResponse(
        400,
        "One or more photos could not be verified as a valid JPEG, PNG, or WebP image.",
      );
    }
    normalizedPhotos.push(normalized);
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
  try {
    for (const photo of normalizedPhotos) {
      const path = `${user.id}/${randomUUID()}.${photo.extension}`;
      uploadedPaths.push(path);
      const { error: uploadError } = await serviceClient.storage
        .from(reviewPhotoBucket)
        .upload(path, photo.bytes, {
          cacheControl: "31536000",
          contentType: photo.contentType,
          upsert: false,
        });

      if (uploadError) {
        await removeUploadedPhotos(serviceClient, uploadedPaths);
        return errorResponse(500, "A review photo could not be saved.");
      }
    }

    const { error: insertError } = await serviceClient
      .from("customer_reviews")
      .insert({
        author_name: authorName,
        body: body.value,
        customer_id: user.id,
        links: links.value,
        photo_paths: uploadedPaths,
        project_id: projectId.value,
        status: "pending",
      });

    if (insertError) {
      await removeUploadedPhotos(serviceClient, uploadedPaths);
      if (insertError.code === "23505") {
        return errorResponse(
          409,
          "A review has already been submitted for this project.",
        );
      }
      console.error("Review insertion failed.");
      return errorResponse(500, "Your review could not be submitted. Please try again.");
    }

    return Response.json(
      { submitted: true, message: "Your review has been submitted for approval." },
      { status: 201 },
    );
  } catch {
    await removeUploadedPhotos(serviceClient, uploadedPaths);
    console.error("Review submission failed.");
    return errorResponse(500, "Your review could not be submitted. Please try again.");
  }
}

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

  let client: ReturnType<typeof createServiceRoleClient>;
  try {
    client = createServiceRoleClient();
  } catch {
    return errorResponse(500, "Supabase server configuration is unavailable.");
  }

  let query = client
    .from("customer_reviews")
    .select(reviewColumns)
    .eq("status", "approved")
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
    console.error("Public reviews could not be loaded.");
    return errorResponse(500, "Reviews could not be loaded. Please try again.");
  }

  const pageReviews = data.slice(0, pageSize);
  const reviews = [];
  for (const review of pageReviews) {
    const photoUrls: string[] = [];
    for (const path of review.photo_paths) {
      const { data: signedPhoto, error: signingError } = await client.storage
        .from(reviewPhotoBucket)
        .createSignedUrl(path, signedPhotoLifetimeSeconds);
      if (signingError || !signedPhoto) {
        console.error("An approved review photo could not be signed.");
        return errorResponse(500, "Reviews could not be loaded. Please try again.");
      }
      photoUrls.push(signedPhoto.signedUrl);
    }

    reviews.push({
      id: review.id,
      author_name: review.author_name,
      body: review.body,
      links: review.links,
      created_at: review.created_at,
      photo_urls: photoUrls,
    });
  }

  return Response.json({
    hasMore: data.length > pageSize,
    reviews,
  });
}
