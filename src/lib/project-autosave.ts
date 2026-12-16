import type { ProjectContextDraft } from "@/lib/project-context";

export type ProjectContextSaveResult =
  | {
      ok: true;
      revision: number;
      savedAt: string;
      updatedAt: string;
    }
  | { ok: false; status: number; message: string };

export async function saveProjectContext(
  projectId: string,
  expectedRevision: number,
  context: ProjectContextDraft,
  request: typeof fetch = fetch,
): Promise<ProjectContextSaveResult> {
  let response: Response;
  try {
    response = await request(`/api/projects/${projectId}/context`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedRevision, context }),
    });
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Your changes could not be confirmed. They remain on this device.",
    };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : "Your changes could not be saved. They remain on this device.";
    return { ok: false, status: response.status, message };
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("projectId" in body) ||
    body.projectId !== projectId ||
    !("context" in body) ||
    typeof body.context !== "object" ||
    body.context === null ||
    !("version" in body.context) ||
    body.context.version !== 1 ||
    !("revision" in body.context) ||
    typeof body.context.revision !== "number" ||
    !Number.isSafeInteger(body.context.revision) ||
    !("savedAt" in body.context) ||
    typeof body.context.savedAt !== "string" ||
    !("updatedAt" in body) ||
    typeof body.updatedAt !== "string"
  ) {
    return {
      ok: false,
      status: response.status,
      message: "The save response could not be confirmed. Your changes remain on this device.",
    };
  }

  return {
    ok: true,
    revision: body.context.revision,
    savedAt: body.context.savedAt,
    updatedAt: body.updatedAt,
  };
}

export function isLatestAutosaveResult(
  requestSequence: number,
  currentSequence: number,
): boolean {
  return requestSequence === currentSequence;
}
