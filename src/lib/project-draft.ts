export type ProjectMessage = {
  id: string;
  text: string;
  createdAt: number;
};

export type ProjectDraft = {
  version: 2;
  serviceId: string;
  offerId: string;
  messages: ProjectMessage[];
  answers: Record<string, string>;
  briefEdits: Record<string, string>;
  acceptedAt?: number;
};

const storagePrefix = "wizrd-labs:project-draft:v2";
const legacyStoragePrefix = "wizrd-labs:project-draft:v1";

export function getProjectDraftKey(
  serviceId: string,
  packageId: string,
): string {
  return `${storagePrefix}:${serviceId}:${packageId}`;
}

export function createEmptyProjectDraft(
  serviceId: string,
  offerId: string,
): ProjectDraft {
  return {
    version: 2,
    serviceId,
    offerId,
    messages: [],
    answers: {},
    briefEdits: {},
  };
}

export function getLegacyProjectDraftKeys(
  legacyServiceIds: readonly string[] = [],
  legacyPackageIds: readonly string[] = [],
): string[] {
  const keys = legacyServiceIds.flatMap((serviceId) =>
    legacyPackageIds.map((packageId) =>
      `${legacyStoragePrefix}:${serviceId}:${packageId}`,
    ),
  );
  return [...keys, ...legacyServiceIds.flatMap((serviceId) =>
    legacyPackageIds.map((packageId) =>
      `${storagePrefix}:${serviceId}:${packageId}`,
    ),
  )];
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
    const parts = key.split(":");
    return createEmptyProjectDraft(
      parts.at(-2) ?? "",
      parts.at(-1) ?? "",
    );
  }

  let parsedDraft: unknown;
  try {
    parsedDraft = JSON.parse(serializedDraft);
  } catch {
    throw new Error(
      "The saved project draft could not be read. Clear the local draft to start again.",
    );
  }

  if (isLegacyProjectDraft(parsedDraft)) {
    const parts = key.split(":");
    const offerId = parts.at(-1) ?? "";
    const serviceId = parts.at(-2) ?? "";
    return {
      version: 2,
      serviceId: serviceId ?? "",
      offerId: offerId ?? "",
      messages: parsedDraft.messages,
      answers: {},
      briefEdits: {},
      acceptedAt: parsedDraft.acceptedAt,
    };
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
  if (draft.version !== 2) {
    return false;
  }
  if (
    typeof draft.serviceId !== "string" ||
    typeof draft.offerId !== "string"
  ) {
    return false;
  }
  if (
    typeof draft.answers !== "object" ||
    draft.answers === null ||
    Array.isArray(draft.answers) ||
    typeof draft.briefEdits !== "object" ||
    draft.briefEdits === null ||
    Array.isArray(draft.briefEdits)
  ) {
    return false;
  }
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

  const answersAreValid = Object.values(draft.answers).every(
    (answer) => typeof answer === "string",
  );
  const briefEditsAreValid = Object.values(draft.briefEdits).every(
    (edit) => typeof edit === "string",
  );

  return (
    messagesAreValid &&
    acceptanceIsValid &&
    answersAreValid &&
    briefEditsAreValid
  );
}

function isLegacyProjectDraft(
  value: unknown,
): value is { messages: ProjectMessage[]; acceptedAt?: number } {
  if (typeof value !== "object" || value === null) return false;
  const draft = value as Record<string, unknown>;
  if (draft.version !== undefined) return false;
  if (!Array.isArray(draft.messages)) return false;
  return draft.messages.every(
    (message) =>
      typeof message === "object" &&
      message !== null &&
      typeof (message as Record<string, unknown>).id === "string" &&
      typeof (message as Record<string, unknown>).text === "string" &&
      typeof (message as Record<string, unknown>).createdAt === "number",
  );
}
