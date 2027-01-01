import { createClient as createCookieClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export async function GET(): Promise<Response> {
  const customerClient = await createCookieClient();
  if (!customerClient) {
    return Response.json(
      { error: "Supabase server configuration is unavailable." },
      { status: 500 },
    );
  }

  const {
    data: { user },
    error: authError,
  } = await customerClient.auth.getUser();
  if (authError || !user || user.is_anonymous) {
    return Response.json(
      { error: "A signed-in customer session is required." },
      { status: 401 },
    );
  }

  const { data: projects, error: projectsError } = await customerClient
    .from("projects")
    .select("id, service_name_snapshot, offer_name_snapshot, created_at")
    .eq("customer_id", user.id)
    .eq("status", "completed")
    .order("created_at", { ascending: false });
  if (projectsError) {
    return Response.json(
      { error: "Your completed projects could not be loaded." },
      { status: 500 },
    );
  }

  if (!projects.length) {
    return Response.json({ projects: [] });
  }

  let serviceClient: ReturnType<typeof createServiceRoleClient>;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return Response.json(
      { error: "Review submissions are unavailable right now." },
      { status: 500 },
    );
  }

  const projectIds = projects.map((project) => project.id);
  const { data: reviews, error: reviewsError } = await serviceClient
    .from("customer_reviews")
    .select("project_id")
    .in("project_id", projectIds);
  if (reviewsError) {
    return Response.json(
      { error: "Review eligibility could not be checked." },
      { status: 500 },
    );
  }

  const alreadyReviewed = new Set(reviews.map((review) => review.project_id));
  return Response.json({
    projects: projects.map((project) => ({
      id: project.id,
      service_name: project.service_name_snapshot,
      offer_name: project.offer_name_snapshot,
      created_at: project.created_at,
      already_submitted: alreadyReviewed.has(project.id),
    })),
  });
}
