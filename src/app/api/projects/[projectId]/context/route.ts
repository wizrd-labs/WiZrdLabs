import { createClient } from "@/lib/supabase/server";
import {
  parseProjectContextDraft,
  readStoredProjectContext,
} from "@/lib/project-context";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maxRequestBodyBytes = 20 * 1024;
const maxContextBytes = 16 * 1024;

type RouteContext = { params: Promise<{ projectId: string }> };
type CookieClient = NonNullable<Awaited<ReturnType<typeof createClient>>>;

function errorResponse(status: number, message: string): Response {
  return Response.json(
    { error: message },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(", ")}]`;
  }
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}: ${stableStringify((value as Record<string, unknown>)[key])}`)
    .join(", ")}}`;
}

async function getProjectUpdate(
  customerClient: CookieClient,
  projectId: string,
  body: unknown,
): Promise<Response> {
  if (!isPlainObject(body)) {
    return errorResponse(400, "Request body must be a JSON object.");
  }
  const keys = Object.keys(body);
  if (
    keys.length !== 2 ||
    !Object.hasOwn(body, "expectedRevision") ||
    !Object.hasOwn(body, "context") ||
    typeof body.expectedRevision !== "number" ||
    !Number.isSafeInteger(body.expectedRevision) ||
    (body.expectedRevision as number) < 0
  ) {
    return errorResponse(400, "Request must contain an expected revision and context.");
  }

  const parsedDraft = parseProjectContextDraft(body.context);
  if (!parsedDraft.ok) {
    return errorResponse(400, "Project context is malformed or contains unsupported fields.");
  }
  const expectedRevision = body.expectedRevision as number;
  if (
    Buffer.byteLength(stableStringify(parsedDraft.value), "utf8") >
    maxContextBytes
  ) {
    return errorResponse(413, "Project context exceeds the 16 KB database limit.");
  }

  const { data, error } = await customerClient.rpc("save_project_context", {
    p_project_id: projectId,
    p_expected_revision: expectedRevision,
    p_context: parsedDraft.value,
  });
  if (error?.code === "54000") {
    return errorResponse(413, "Project context exceeds the 16 KB database limit.");
  }
  if (error?.code === "23514") {
    return errorResponse(400, "Project context is malformed or exceeds its allowed field limits.");
  }
  if (error?.code === "42501") {
    return errorResponse(401, "A valid customer session is required.");
  }
  if (error) {
    return errorResponse(500, "The project context could not be saved.");
  }

  const result = Array.isArray(data) ? data[0] : undefined;
  if (!result || typeof result.outcome !== "string") {
    return errorResponse(500, "The project context save returned an invalid result.");
  }
  if (result.outcome === "inaccessible") {
    return errorResponse(404, "The project was not found.");
  }
  if (result.outcome === "conflict") {
    const { data: currentProject, error: currentProjectError } =
      await customerClient
        .from("projects")
        .select("id, business_context, status, updated_at")
        .eq("id", projectId)
        .maybeSingle();
    if (currentProjectError) {
      return errorResponse(500, "The save conflict could not be confirmed.");
    }
    if (!currentProject) {
      return errorResponse(404, "The project was not found.");
    }
    const currentContext = readStoredProjectContext(
      currentProject.business_context,
    );
    if (
      currentProject.status === "consultation" &&
      currentContext.ok &&
      currentContext.revision > expectedRevision &&
      stableStringify(currentContext.value) ===
        stableStringify(parsedDraft.value)
    ) {
      return jsonResponse({
        projectId,
        context: currentProject.business_context,
        updatedAt: currentProject.updated_at,
      });
    }
    return jsonResponse(
      {
        error:
          currentProject.status === "consultation"
            ? "A newer project version was saved elsewhere. Reload before continuing."
            : "Only saved consultation projects can be edited.",
      },
      409,
    );
  }
  if (
    result.outcome !== "saved" ||
    result.saved_project_id !== projectId ||
    !result.saved_context ||
    typeof result.saved_updated_at !== "string"
  ) {
    return errorResponse(500, "The project context save returned an invalid result.");
  }
  const savedContext = readStoredProjectContext(result.saved_context);
  if (
    !savedContext.ok ||
    savedContext.revision !== expectedRevision + 1
  ) {
    return errorResponse(500, "The saved project context could not be confirmed.");
  }

  return jsonResponse({
    projectId,
    context: result.saved_context,
    updatedAt: result.saved_updated_at,
  });
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const { projectId: rawProjectId } = await params;
    if (!projectIdPattern.test(rawProjectId)) {
      return errorResponse(400, "A valid project UUID is required.");
    }

    const customerClient = await createClient();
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

    if (!request.body) {
      return errorResponse(400, "Request body is required.");
    }
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxRequestBodyBytes) {
          await reader.cancel().catch(() => undefined);
          return errorResponse(413, "Request body exceeds the 20 KB limit.");
        }
        chunks.push(value);
      }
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
      return errorResponse(400, "Request body must be valid UTF-8.");
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return errorResponse(400, "Request body must contain valid JSON.");
    }

    return await getProjectUpdate(
      customerClient,
      rawProjectId.toLowerCase(),
      body,
    );
  } catch {
    return errorResponse(500, "The project context could not be saved.");
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const { projectId: rawProjectId } = await params;
    if (!projectIdPattern.test(rawProjectId)) {
      return errorResponse(400, "A valid project UUID is required.");
    }

    const customerClient = await createClient();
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

    const { data: project, error } = await customerClient
      .from("projects")
      .select("id, customer_id, business_context, status, updated_at")
      .eq("id", rawProjectId.toLowerCase())
      .maybeSingle();
    if (error) {
      return errorResponse(500, "The project could not be loaded.");
    }
    if (!project || project.customer_id !== user.id) {
      return errorResponse(404, "The project was not found.");
    }
    if (!readStoredProjectContext(project.business_context).ok) {
      return errorResponse(409, "The saved project context is malformed.");
    }

    return jsonResponse({
      projectId: project.id,
      context: project.business_context,
      updatedAt: project.updated_at,
    });
  } catch {
    return errorResponse(500, "The project context could not be loaded.");
  }
}
