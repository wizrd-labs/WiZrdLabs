import "server-only";

import { catalogueVersion, getPackage, getService } from "@/data/services";
import { createCatalogueSelectionSnapshot } from "@/lib/catalogue-selection-snapshot";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request): Promise<Response> {
  const customerClient = await createClient();
  if (!customerClient) {
    return errorResponse(503, "Consultations are temporarily unavailable.");
  }

  const {
    data: { user },
    error: authError,
  } = await customerClient.auth.getUser();
  if (authError || !user) {
    return errorResponse(401, "Sign in to approve this consultation.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "The consultation selection is invalid.");
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return errorResponse(400, "The consultation selection is invalid.");
  }
  const intent = body as Record<string, unknown>;
  if (
    typeof intent.serviceId !== "string" ||
    typeof intent.offerId !== "string" ||
    (intent.offerType !== "package" && intent.offerType !== "standalone")
  ) {
    return errorResponse(400, "Choose a valid service and package.");
  }

  const service = getService(intent.serviceId);
  if (!service || service.id !== intent.serviceId) {
    return errorResponse(404, "The selected service is no longer available.");
  }
  const offer = getPackage(service, intent.offerId);
  if (!offer || offer.id !== intent.offerId || offer.kind !== intent.offerType) {
    return errorResponse(404, "The selected package is no longer available.");
  }

  try {
    const serviceClient = createServiceRoleClient();
    const { data, error } = await serviceClient.rpc(
      "server_create_or_resume_consultation_draft",
      {
        p_customer_id: user.id,
        p_service_key: service.id,
        p_offer_key: offer.id,
        p_offer_type: offer.kind,
        p_service_name_snapshot: service.name,
        p_offer_name_snapshot: offer.name,
        p_catalogue_version: catalogueVersion,
        p_selection_snapshot: createCatalogueSelectionSnapshot(
          catalogueVersion,
          service,
          offer,
        ),
        p_start_new: false,
        p_request_id: null,
      },
    );

    if (
      error ||
      !data?.[0] ||
      !uuidPattern.test(data[0].id) ||
      !Number.isSafeInteger(data[0].revision) ||
      data[0].revision < 0
    ) {
      return errorResponse(
        500,
        "The consultation draft could not be opened. Please retry.",
      );
    }

    return Response.json({
      draft: { id: data[0].id, revision: data[0].revision },
    });
  } catch {
    return errorResponse(
      503,
      "Consultations are temporarily unavailable. Please retry.",
    );
  }
}
