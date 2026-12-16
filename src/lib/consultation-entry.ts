import type { SelectableOffer, ServiceOption } from "@/data/services";

export type ConsultationEntryResult =
  | { status: "created"; projectId: string }
  | { status: "unauthenticated" }
  | { status: "failed"; message: string };

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createConsultationProject(
  service: ServiceOption,
  offer: SelectableOffer,
  idempotencyKey: string,
  request: typeof fetch = fetch,
): Promise<ConsultationEntryResult> {
  let response: Response;
  try {
    response = await request("/api/projects", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        serviceId: service.id,
        offerId: offer.id,
        offerType: offer.kind,
        idempotencyKey,
        businessContext: null,
      }),
    });
  } catch {
    return {
      status: "failed",
      message: "The consultation could not be confirmed. Retry safely; the same request key will be reused.",
    };
  }

  if (response.status === 401) {
    return { status: "unauthenticated" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const project =
    typeof body === "object" &&
    body !== null &&
    "project" in body &&
    typeof body.project === "object" &&
    body.project !== null
      ? body.project
      : null;
  const projectId =
    project && "id" in project && typeof project.id === "string"
      ? project.id
      : null;
  const status =
    project && "status" in project && typeof project.status === "string"
      ? project.status
      : null;
  if (
    !response.ok ||
    !projectId ||
    !projectIdPattern.test(projectId) ||
    status !== "consultation"
  ) {
    return {
      status: "failed",
      message:
        "The consultation could not be confirmed. Retry safely; the same request key will be reused.",
    };
  }
  return { status: "created", projectId: projectId.toLowerCase() };
}
