import { createHash } from "node:crypto";
import {
  catalogueVersion,
  getPackage,
  getService,
} from "@/data/services";
import { createCatalogueSelectionSnapshot } from "@/lib/catalogue-selection-snapshot";
import { createClient as createCookieClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import type { Database, Json } from "@/lib/supabase/database.types";

const idempotencyConstraint = "projects_customer_idempotency_key_key";
const maxRequestBodyBytes = 64 * 1024;
const maxBusinessContextBytes = 16 * 1024;
const maxSelectionSnapshotBytes = 64 * 1024;
const maxBusinessContextDepth = 100;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const customerProjectColumns =
  "id, customer_id, service_key, offer_key, offer_type, service_name_snapshot, offer_name_snapshot, catalogue_version, selection_snapshot, business_context, status, created_at, updated_at, submitted_at" as const;

type ProjectIntent = {
  serviceId: string;
  offerId: string;
  offerType: "package" | "standalone";
  idempotencyKey: string;
  businessContext: Record<string, Json> | null;
};

type ParsedIntent =
  | { ok: true; value: ProjectIntent }
  | { ok: false; message: string };

type ParsedJsonBody =
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413; message: string };

type CookieClient = NonNullable<Awaited<ReturnType<typeof createCookieClient>>>;

class InvalidJsonValueError extends Error {}

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

async function readJsonBody(request: Request): Promise<ParsedJsonBody> {
  if (!request.body) {
    return { ok: false, status: 400, message: "Request body is required." };
  }

  const reader = request.body.getReader();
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
        await reader.cancel().catch(() => undefined);
        return {
          ok: false,
          status: 413,
          message: "Request body exceeds the 64 KB limit.",
        };
      }
      chunks.push(value);
    }
  } catch {
    return {
      ok: false,
      status: 400,
      message: "Request body could not be read.",
    };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return {
      ok: false,
      status: 400,
      message: "Request body must be valid UTF-8.",
    };
  }

  try {
    const value: unknown = JSON.parse(text);
    return { ok: true, value };
  } catch {
    return {
      ok: false,
      status: 400,
      message: "Request body must contain valid JSON.",
    };
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isValidPostgresText(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index);
    if (codeUnit === 0) {
      return false;
    }
    if (codeUnit >= 0xd800 && codeUnit <= 0xdbff) {
      const nextCodeUnit = value.charCodeAt(index + 1);
      if (!(nextCodeUnit >= 0xdc00 && nextCodeUnit <= 0xdfff)) {
        return false;
      }
      index += 1;
    } else if (codeUnit >= 0xdc00 && codeUnit <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function normalizeJsonObject(
  value: Record<string, unknown>,
  depth: number,
): Record<string, Json> {
  if (depth > maxBusinessContextDepth) {
    throw new InvalidJsonValueError();
  }

  const normalized: Record<string, Json> = Object.create(null);
  for (const key of Object.keys(value).sort()) {
    if (!isValidPostgresText(key)) {
      throw new InvalidJsonValueError();
    }
    normalized[key] = normalizeJson(value[key], depth + 1);
  }
  return normalized;
}

function normalizeJson(value: unknown, depth: number): Json {
  if (depth > maxBusinessContextDepth) {
    throw new InvalidJsonValueError();
  }

  if (
    value === null ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "string") {
    if (!isValidPostgresText(value)) {
      throw new InvalidJsonValueError();
    }
    return value;
  }

  if (typeof value === "number") {
    if (
      !Number.isFinite(value) ||
      (Number.isInteger(value) && !Number.isSafeInteger(value))
    ) {
      throw new InvalidJsonValueError();
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeJson(item, depth + 1));
  }

  if (isPlainObject(value)) {
    return normalizeJsonObject(value, depth);
  }

  throw new InvalidJsonValueError();
}

function serializeNumber(value: number): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) {
    throw new InvalidJsonValueError();
  }

  const [mantissa, exponentText] = serialized.toLowerCase().split("e");
  if (exponentText === undefined) {
    return serialized;
  }

  const exponent = Number(exponentText);
  const sign = mantissa.startsWith("-") ? "-" : "";
  const unsignedMantissa = sign ? mantissa.slice(1) : mantissa;
  const decimalIndex = unsignedMantissa.indexOf(".");
  const digits = unsignedMantissa.replace(".", "");
  const decimalPosition =
    (decimalIndex === -1 ? unsignedMantissa.length : decimalIndex) + exponent;

  if (decimalPosition <= 0) {
    return `${sign}0.${"0".repeat(-decimalPosition)}${digits}`;
  }
  if (decimalPosition >= digits.length) {
    return `${sign}${digits}${"0".repeat(decimalPosition - digits.length)}`;
  }
  return `${sign}${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
}

function stableStringify(value: Json): string {
  if (value === null) {
    return "null";
  }
  if (typeof value === "string" || typeof value === "boolean") {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new InvalidJsonValueError();
    }
    return serialized;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new InvalidJsonValueError();
    }
    return serializeNumber(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(", ")}]`;
  }

  const entries = Object.keys(value)
    .sort()
    .map((key) => {
      const item = value[key];
      if (item === undefined) {
        throw new InvalidJsonValueError();
      }
      return `${JSON.stringify(key)}: ${stableStringify(item)}`;
    });
  return `{${entries.join(", ")}}`;
}

function parseIntent(value: unknown): ParsedIntent {
  if (!isPlainObject(value)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }

  const allowedFields = new Set([
    "serviceId",
    "offerId",
    "offerType",
    "idempotencyKey",
    "businessContext",
  ]);
  if (Object.keys(value).some((key) => !allowedFields.has(key))) {
    return { ok: false, message: "Request contains unsupported fields." };
  }

  const { serviceId, offerId, offerType, idempotencyKey } = value;
  if (
    typeof serviceId !== "string" ||
    serviceId.length === 0 ||
    serviceId !== serviceId.trim()
  ) {
    return { ok: false, message: "serviceId must be a non-empty canonical string." };
  }
  if (
    typeof offerId !== "string" ||
    offerId.length === 0 ||
    offerId !== offerId.trim()
  ) {
    return { ok: false, message: "offerId must be a non-empty canonical string." };
  }
  if (offerType !== "package" && offerType !== "standalone") {
    return {
      ok: false,
      message: "offerType must be package or standalone.",
    };
  }
  if (typeof idempotencyKey !== "string" || !uuidPattern.test(idempotencyKey)) {
    return { ok: false, message: "idempotencyKey must be a UUID." };
  }

  const rawContext = Object.prototype.hasOwnProperty.call(
    value,
    "businessContext",
  )
    ? value.businessContext
    : null;

  let businessContext: Record<string, Json> | null;
  if (rawContext === null) {
    businessContext = null;
  } else if (!isPlainObject(rawContext)) {
    return {
      ok: false,
      message: "businessContext must be a JSON object or null.",
    };
  } else {
    try {
      businessContext = normalizeJsonObject(rawContext, 0);
      if (
        Buffer.byteLength(stableStringify(businessContext), "utf8") >
        maxBusinessContextBytes
      ) {
        return {
          ok: false,
          message: "businessContext exceeds the 16 KB limit.",
        };
      }
    } catch (error) {
      if (error instanceof InvalidJsonValueError) {
        return {
          ok: false,
          message: "businessContext contains unsupported or malformed JSON data.",
        };
      }
      throw error;
    }
  }

  return {
    ok: true,
    value: {
      serviceId,
      offerId,
      offerType,
      idempotencyKey: idempotencyKey.toLowerCase(),
      businessContext,
    },
  };
}

function createRequestFingerprint(intent: ProjectIntent): string {
  const fingerprintInput: Json = {
    service_key: intent.serviceId,
    offer_key: intent.offerId,
    offer_type: intent.offerType,
    business_context: intent.businessContext,
  };

  return createHash("sha256")
    .update(stableStringify(fingerprintInput), "utf8")
    .digest("hex");
}

async function findExistingProject(
  client: ReturnType<typeof createServiceRoleClient>,
  customerId: string,
  idempotencyKey: string,
) {
  return client
    .from("projects")
    .select("id, customer_id, status, idempotency_key, request_fingerprint")
    .eq("customer_id", customerId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
}

function isIdempotencyUniqueViolation(error: {
  code: string;
  message: string;
}): boolean {
  if (error.code !== "23505") {
    return false;
  }

  const match = error.message.match(
    /^duplicate key value violates unique constraint "([^"]+)"$/,
  );
  return match?.[1] === idempotencyConstraint;
}

async function readProjectThroughRls(
  client: CookieClient,
  projectId: string,
  status: 200 | 201,
): Promise<Response> {
  const { data, error } = await client
    .from("projects")
    .select(customerProjectColumns)
    .eq("id", projectId)
    .maybeSingle();

  if (error || !data) {
    return errorResponse(
      500,
      "The project could not be read with customer access.",
    );
  }

  return Response.json({ project: data }, { status });
}

export async function POST(request: Request): Promise<Response> {
  try {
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
    const customerId = user.id;

    const jsonBody = await readJsonBody(request);
    if (!jsonBody.ok) {
      return errorResponse(jsonBody.status, jsonBody.message);
    }

    const parsed = parseIntent(jsonBody.value);
    if (!parsed.ok) {
      return errorResponse(400, parsed.message);
    }
    const intent = parsed.value;
    const requestFingerprint = createRequestFingerprint(intent);

    const serviceClient = createServiceRoleClient();
    const { data: existingProject, error: lookupError } =
      await findExistingProject(
        serviceClient,
        customerId,
        intent.idempotencyKey,
      );
    if (lookupError) {
      return errorResponse(500, "Project idempotency lookup failed.");
    }
    if (existingProject) {
      if (existingProject.request_fingerprint !== requestFingerprint) {
        return errorResponse(
          409,
          "This idempotency key was already used for a different request.",
        );
      }
      return readProjectThroughRls(customerClient, existingProject.id, 200);
    }

    const service = getService(intent.serviceId);
    if (!service) {
      return errorResponse(404, "The selected service was not found.");
    }
    const offer = getPackage(service, intent.offerId);
    if (!offer) {
      return errorResponse(404, "The selected offer was not found.");
    }
    if (service.id !== intent.serviceId || offer.id !== intent.offerId) {
      return errorResponse(
        400,
        "Use canonical service and offer identifiers.",
      );
    }
    if (offer.kind !== intent.offerType) {
      return errorResponse(
        400,
        "offerType does not match the selected catalogue offer.",
      );
    }

    const normalizedSnapshot = normalizeJson(
      createCatalogueSelectionSnapshot(catalogueVersion, service, offer),
      0,
    );
    if (
      normalizedSnapshot === null ||
      typeof normalizedSnapshot !== "object" ||
      Array.isArray(normalizedSnapshot)
    ) {
      return errorResponse(500, "The catalogue snapshot could not be created.");
    }
    if (
      Buffer.byteLength(stableStringify(normalizedSnapshot), "utf8") >
      maxSelectionSnapshotBytes
    ) {
      return errorResponse(
        500,
        "The catalogue selection exceeds the database snapshot size limit.",
      );
    }

    const { data: insertedProject, error: insertError } = await serviceClient
      .from("projects")
      .insert({
        customer_id: customerId,
        service_key: service.id,
        offer_key: offer.id,
        offer_type: offer.kind,
        service_name_snapshot: service.name,
        offer_name_snapshot: offer.name,
        catalogue_version: catalogueVersion,
        selection_snapshot: normalizedSnapshot,
        business_context: intent.businessContext,
        idempotency_key: intent.idempotencyKey,
        request_fingerprint: requestFingerprint,
      })
      .select("id")
      .single();

    if (insertError) {
      if (!isIdempotencyUniqueViolation(insertError)) {
        return errorResponse(500, "Project creation failed.");
      }

      const { data: winningProject, error: winningLookupError } =
        await findExistingProject(
          serviceClient,
          customerId,
          intent.idempotencyKey,
        );
      if (winningLookupError || !winningProject) {
        return errorResponse(
          500,
          "The project creation conflict could not be resolved. Please retry.",
        );
      }
      if (winningProject.request_fingerprint !== requestFingerprint) {
        return errorResponse(
          409,
          "This idempotency key was already used for a different request.",
        );
      }
      return readProjectThroughRls(customerClient, winningProject.id, 200);
    }

    if (!insertedProject) {
      return errorResponse(500, "Project creation returned no project ID.");
    }
    return readProjectThroughRls(customerClient, insertedProject.id, 201);
  } catch {
    return errorResponse(500, "An unexpected project creation error occurred.");
  }
}
