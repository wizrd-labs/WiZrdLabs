export type ProjectMessage = {
  id: string;
  text: string;
  createdAt: number;
};

export type ProjectDraft = {
  messages: ProjectMessage[];
  acceptedAt?: number;
};

const storagePrefix = "wizrd-labs:project-draft:v1";

export function getProjectDraftKey(
  serviceId: string,
  packageId: string,
): string {
  return `${storagePrefix}:${serviceId}:${packageId}`;
}

export function getLegacyProjectDraftKeys(
  legacyServiceIds: readonly string[] = [],
  legacyPackageIds: readonly string[] = [],
): string[] {
  return legacyServiceIds.flatMap((serviceId) =>
    legacyPackageIds.map((packageId) => getProjectDraftKey(serviceId, packageId)),
  );
}

export function readProjectDraft(
  key: string,
  legacyKeys: readonly string[] = [],
): ProjectDraft {
  const serializedDraft =
    window.sessionStorage.getItem(key) ??
    legacyKeys
      .map((legacyKey) => window.sessionStorage.getItem(legacyKey))
      .find((value) => value !== null);
  if (!serializedDraft) {
    return { messages: [] };
  }

  let parsedDraft: unknown;
  try {
    parsedDraft = JSON.parse(serializedDraft);
  } catch {
    throw new Error(
      "The saved project draft could not be read. Clear the local draft to start again.",
    );
  }

  if (!isProjectDraft(parsedDraft)) {
    throw new Error(
      "The saved project draft has an invalid format. Clear the local draft to start again.",
    );
  }

  return parsedDraft;
}

export function writeProjectDraft(key: string, draft: ProjectDraft): void {
  window.sessionStorage.setItem(key, JSON.stringify(draft));
}

export function clearProjectDraft(
  key: string,
  legacyKeys: readonly string[] = [],
): void {
  window.sessionStorage.removeItem(key);
  legacyKeys.forEach((legacyKey) =>
    window.sessionStorage.removeItem(legacyKey),
  );
}

function isProjectDraft(value: unknown): value is ProjectDraft {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const draft = value as Record<string, unknown>;
  if (!Array.isArray(draft.messages)) {
    return false;
  }

  const messagesAreValid = draft.messages.every(
    (message: unknown) =>
      typeof message === "object" &&
      message !== null &&
      typeof (message as Record<string, unknown>).id === "string" &&
      typeof (message as Record<string, unknown>).text === "string" &&
      typeof (message as Record<string, unknown>).createdAt === "number",
  );
  const acceptanceIsValid =
    draft.acceptedAt === undefined || typeof draft.acceptedAt === "number";

  return messagesAreValid && acceptanceIsValid;
}
