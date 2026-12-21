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
  idempotencyKey?: string;
  consultationDraftId?: string;
  consultationRevision?: number;
};

const storagePrefix = "wizrd-labs:project-draft:v2";
const legacyStoragePrefix = "wizrd-labs:project-draft:v1";
const idempotencyStorageSuffix = ":pending-idempotency-key";
const cleanupReceiptStorageSuffix = ":project-cleanup-receipt";
const idempotencyKeyPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const projectIdPattern = idempotencyKeyPattern;

export type ProjectCleanupReceipt = {
  version: 1;
  projectId: string;
  idempotencyKey: string;
};

export type ProjectDraftCleanupStatus =
  | "ready"
  | "retry"
  | "retry-creation"
  | "blocked";

function getIdempotencyStorageKey(draftKey: string): string {
  return `${draftKey}${idempotencyStorageSuffix}`;
}

function getCleanupReceiptStorageKey(draftKey: string): string {
  return `${draftKey}${cleanupReceiptStorageSuffix}`;
}

function isIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && idempotencyKeyPattern.test(value);
}

function isProjectCleanupReceipt(value: unknown): value is ProjectCleanupReceipt {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const receipt = value as Record<string, unknown>;
  return (
    receipt.version === 1 &&
    typeof receipt.projectId === "string" &&
    projectIdPattern.test(receipt.projectId) &&
    isIdempotencyKey(receipt.idempotencyKey) &&
    Object.keys(receipt).length === 3
  );
}

function getEmbeddedIdempotencyKey(serializedDraft: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(serializedDraft);
    const embeddedKey =
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>).idempotencyKey
        : undefined;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed) &&
      isIdempotencyKey(embeddedKey)
    ) {
      return embeddedKey;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function getStoredIdempotencyKeys(
  key: string,
  legacyKeys: readonly string[],
): string[] {
  const idempotencyKeys: string[] = [];
  for (const draftKey of [key, ...legacyKeys]) {
    const storedKey = window.sessionStorage.getItem(
      getIdempotencyStorageKey(draftKey),
    );
    if (isIdempotencyKey(storedKey)) {
      idempotencyKeys.push(storedKey);
    }

    const serializedDraft = window.sessionStorage.getItem(draftKey);
    if (serializedDraft !== null) {
      const embeddedKey = getEmbeddedIdempotencyKey(serializedDraft);
      if (embeddedKey) {
        idempotencyKeys.push(embeddedKey);
      }
    }
  }
  return idempotencyKeys;
}

function hasMalformedStoredIdempotencyKey(
  key: string,
  legacyKeys: readonly string[],
): boolean {
  for (const draftKey of [key, ...legacyKeys]) {
    const storedKey = window.sessionStorage.getItem(
      getIdempotencyStorageKey(draftKey),
    );
    if (storedKey !== null && !isIdempotencyKey(storedKey)) {
      return true;
    }

    const serializedDraft = window.sessionStorage.getItem(draftKey);
    if (serializedDraft === null) {
      continue;
    }

    try {
      const parsed: unknown = JSON.parse(serializedDraft);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        !Array.isArray(parsed) &&
        Object.prototype.hasOwnProperty.call(parsed, "idempotencyKey") &&
        !isIdempotencyKey(
          (parsed as Record<string, unknown>).idempotencyKey,
        )
      ) {
        return true;
      }
    } catch {
      continue;
    }
  }
  return false;
}

function getStoredIdempotencyKey(
  key: string,
  legacyKeys: readonly string[],
): string | undefined {
  for (const draftKey of [key, ...legacyKeys]) {
    const storedKey = window.sessionStorage.getItem(
      getIdempotencyStorageKey(draftKey),
    );
    if (isIdempotencyKey(storedKey)) {
      return storedKey;
    }

    const serializedDraft = window.sessionStorage.getItem(draftKey);
    if (serializedDraft !== null) {
      return getEmbeddedIdempotencyKey(serializedDraft);
    }
  }
  return undefined;
}

function readCleanupReceipt(
  key: string,
): { status: "missing" } | { status: "invalid" } | {
  status: "valid";
  receipt: ProjectCleanupReceipt;
} {
  const serialized = window.sessionStorage.getItem(
    getCleanupReceiptStorageKey(key),
  );
  if (serialized === null) {
    return { status: "missing" };
  }

  try {
    const parsed: unknown = JSON.parse(serialized);
    if (isProjectCleanupReceipt(parsed)) {
      return { status: "valid", receipt: parsed };
    }
  } catch {
    return { status: "invalid" };
  }
  return { status: "invalid" };
}

export function getProjectDraftKey(
  serviceId: string,
  packageId: string,
): string {
  return `${storagePrefix}:${serviceId}:${packageId}`;
}

export function getConsultationCreationKey(key: string): string {
  if (hasMalformedStoredIdempotencyKey(key, [])) {
    throw new Error("The saved consultation retry key is invalid.");
  }

  const storedKey = getStoredIdempotencyKey(key, []);
  if (storedKey) {
    return storedKey;
  }

  const cryptoApi = window.crypto;
  let newKey: string;
  if (typeof cryptoApi?.randomUUID === "function") {
    newKey = cryptoApi.randomUUID();
  } else if (typeof cryptoApi?.getRandomValues === "function") {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
    newKey = `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
  } else {
    throw new Error(
      "Secure random values are unavailable. Reload in a secure browser context to continue.",
    );
  }

  if (!isIdempotencyKey(newKey)) {
    throw new Error("A secure consultation retry key could not be created.");
  }
  window.sessionStorage.setItem(getIdempotencyStorageKey(key), newKey);
  return newKey;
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

export function writeProjectCleanupReceipt(
  key: string,
  projectId: string,
  idempotencyKey: string,
): void {
  if (!projectIdPattern.test(projectId) || !isIdempotencyKey(idempotencyKey)) {
    throw new Error("The project cleanup receipt is invalid.");
  }

  const receipt: ProjectCleanupReceipt = {
    version: 1,
    projectId: projectId.toLowerCase(),
    idempotencyKey,
  };
  window.sessionStorage.setItem(
    getCleanupReceiptStorageKey(key),
    JSON.stringify(receipt),
  );
}

export function getProjectDraftCleanupStatus(
  key: string,
  projectId: string,
  legacyKeys: readonly string[] = [],
  cleanupWasExpected = false,
): ProjectDraftCleanupStatus {
  const receiptState = readCleanupReceipt(key);
  const pendingKeys = getStoredIdempotencyKeys(key, legacyKeys);
  if (hasMalformedStoredIdempotencyKey(key, legacyKeys)) {
    return "blocked";
  }
  if (receiptState.status === "invalid") {
    return "blocked";
  }
  if (receiptState.status === "missing") {
    if (!cleanupWasExpected) {
      return pendingKeys.length === 0 ? "ready" : "blocked";
    }

    return new Set(pendingKeys).size === 1 ? "retry-creation" : "blocked";
  }

  if (
    receiptState.receipt.projectId !== projectId.toLowerCase() ||
    pendingKeys.some(
      (pendingKey) => pendingKey !== receiptState.receipt.idempotencyKey,
    )
  ) {
    return "blocked";
  }
  return "retry";
}

export function readProjectDraft(
  key: string,
  legacyKeys: readonly string[] = [],
): ProjectDraft {
  const idempotencyKey = getStoredIdempotencyKey(key, legacyKeys);
  const serializedDraft =
    window.sessionStorage.getItem(key) ??
    legacyKeys
      .map((legacyKey) => window.sessionStorage.getItem(legacyKey))
      .find((value) => value !== null);
  if (!serializedDraft) {
    const parts = key.split(":");
    const emptyDraft = createEmptyProjectDraft(
      parts.at(-2) ?? "",
      parts.at(-1) ?? "",
    );
    if (idempotencyKey) {
      emptyDraft.idempotencyKey = idempotencyKey;
    }
    return emptyDraft;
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
      ...(idempotencyKey ? { idempotencyKey } : {}),
    };
  }

  if (!isProjectDraft(parsedDraft)) {
    throw new Error(
      "The saved project draft has an invalid format. Clear the local draft to start again.",
    );
  }

  return {
    ...parsedDraft,
    ...(idempotencyKey ? { idempotencyKey } : {}),
  };
}

export function writeProjectDraft(key: string, draft: ProjectDraft): void {
  if (
    draft.idempotencyKey !== undefined &&
    !isIdempotencyKey(draft.idempotencyKey)
  ) {
    throw new Error("The project retry key is invalid.");
  }
  if (draft.idempotencyKey) {
    window.sessionStorage.setItem(
      getIdempotencyStorageKey(key),
      draft.idempotencyKey,
    );
  }
  window.sessionStorage.setItem(key, JSON.stringify(draft));
}

export function clearProjectDraft(
  key: string,
  legacyKeys: readonly string[] = [],
): ProjectDraft {
  const idempotencyKey = getStoredIdempotencyKey(key, legacyKeys);
  const parts = key.split(":");
  const nextDraft = createEmptyProjectDraft(
    parts.at(-2) ?? "",
    parts.at(-1) ?? "",
  );
  if (idempotencyKey) {
    nextDraft.idempotencyKey = idempotencyKey;
  }

  writeProjectDraft(key, nextDraft);
  legacyKeys.forEach((legacyKey) => {
    window.sessionStorage.removeItem(legacyKey);
    window.sessionStorage.removeItem(getIdempotencyStorageKey(legacyKey));
  });
  return nextDraft;
}

export function clearProjectDraftWithCleanupReceipt(
  key: string,
  projectId: string,
  legacyKeys: readonly string[] = [],
): boolean {
  const receiptState = readCleanupReceipt(key);
  if (hasMalformedStoredIdempotencyKey(key, legacyKeys)) {
    return false;
  }
  if (
    receiptState.status !== "valid" ||
    receiptState.receipt.projectId !== projectId.toLowerCase()
  ) {
    return false;
  }

  const { idempotencyKey } = receiptState.receipt;
  const draftKeys = [key, ...legacyKeys];
  const pendingKeys = getStoredIdempotencyKeys(key, legacyKeys);
  if (pendingKeys.some((pendingKey) => pendingKey !== idempotencyKey)) {
    return false;
  }

  try {
    if (pendingKeys.length === 0) {
      window.sessionStorage.removeItem(getCleanupReceiptStorageKey(key));
      return true;
    }

    for (const draftKey of draftKeys) {
      const serializedDraft = window.sessionStorage.getItem(draftKey);
      if (serializedDraft !== null) {
        let parsedDraft: unknown;
        try {
          parsedDraft = JSON.parse(serializedDraft);
        } catch {
          parsedDraft = null;
        }

        if (
          typeof parsedDraft === "object" &&
          parsedDraft !== null &&
          !Array.isArray(parsedDraft) &&
          (parsedDraft as Record<string, unknown>).idempotencyKey ===
            idempotencyKey
        ) {
          delete (parsedDraft as Record<string, unknown>).idempotencyKey;
          window.sessionStorage.setItem(
            draftKey,
            JSON.stringify(parsedDraft),
          );
        }
      }

      const storedKey = window.sessionStorage.getItem(
        getIdempotencyStorageKey(draftKey),
      );
      if (storedKey === idempotencyKey) {
        window.sessionStorage.removeItem(
          getIdempotencyStorageKey(draftKey),
        );
      }
    }

    window.sessionStorage.removeItem(getCleanupReceiptStorageKey(key));
    return true;
  } catch (error) {
    if (pendingKeys.length > 0) {
      window.sessionStorage.setItem(
        getIdempotencyStorageKey(key),
        idempotencyKey,
      );
    }
    throw error;
  }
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
  const idempotencyKeyIsValid =
    draft.idempotencyKey === undefined ||
    isIdempotencyKey(draft.idempotencyKey);
  const consultationDraftIdIsValid =
    draft.consultationDraftId === undefined ||
    isIdempotencyKey(draft.consultationDraftId);
  const consultationRevisionIsValid =
    draft.consultationRevision === undefined ||
    (typeof draft.consultationRevision === "number" &&
      Number.isSafeInteger(draft.consultationRevision) &&
      draft.consultationRevision >= 0);

  const answersAreValid = Object.values(draft.answers).every(
    (answer) => typeof answer === "string",
  );
  const briefEditsAreValid = Object.values(draft.briefEdits).every(
    (edit) => typeof edit === "string",
  );

  return (
    messagesAreValid &&
    acceptanceIsValid &&
    idempotencyKeyIsValid &&
    consultationDraftIdIsValid &&
    consultationRevisionIsValid &&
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
