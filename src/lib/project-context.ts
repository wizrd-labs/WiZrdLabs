export type ProjectContextDraft = {
  answers: Record<string, string>;
  notes: string[];
  briefEdits: Record<string, string>;
  acceptedAt: number | null;
};

export type StoredProjectContext = ProjectContextDraft & {
  version: 1;
  revision: number;
  savedAt: string;
};

export type ParsedProjectContext =
  | { ok: true; value: ProjectContextDraft }
  | { ok: false };

export type ReadProjectContext =
  | {
      ok: true;
      revision: number;
      savedAt: string | null;
      value: ProjectContextDraft;
    }
  | { ok: false };

const maxTextLength = 4000;
const maxMapEntries = 80;
const maxNotes = 100;
const allowedDraftKeys = new Set([
  "answers",
  "notes",
  "briefEdits",
  "acceptedAt",
]);

function isValidPostgresText(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    if (codeUnit === 0) return false;
    if (codeUnit >= 0xd800 && codeUnit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index += 1;
    } else if (codeUnit >= 0xdc00 && codeUnit <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
}

function parseTextMap(value: unknown): Record<string, string> | null {
  if (!isPlainObject(value) || Object.keys(value).length > maxMapEntries) {
    return null;
  }

  const result: Record<string, string> = {};
  for (const [key, text] of Object.entries(value)) {
    if (
      !key ||
      key.length > 100 ||
      !isValidPostgresText(key) ||
      typeof text !== "string" ||
      text.length > maxTextLength ||
      !isValidPostgresText(text)
    ) {
      return null;
    }
    result[key] = text;
  }
  return result;
}

export function parseProjectContextDraft(
  value: unknown,
): ParsedProjectContext {
  if (
    !isPlainObject(value) ||
    Object.keys(value).some((key) => !allowedDraftKeys.has(key)) ||
    Object.keys(value).length !== allowedDraftKeys.size
  ) {
    return { ok: false };
  }

  const answers = parseTextMap(value.answers);
  const briefEdits = parseTextMap(value.briefEdits);
  const acceptedAt = value.acceptedAt;
  if (
    !answers ||
    !briefEdits ||
    !Array.isArray(value.notes) ||
    value.notes.length > maxNotes ||
    !value.notes.every(
      (note) =>
        typeof note === "string" &&
        note.length <= maxTextLength &&
        isValidPostgresText(note),
    ) ||
    (acceptedAt !== null &&
      (typeof acceptedAt !== "number" ||
        !Number.isSafeInteger(acceptedAt) ||
        acceptedAt < 0))
  ) {
    return { ok: false };
  }

  return {
    ok: true,
    value: {
      answers,
      notes: [...value.notes],
      briefEdits,
      acceptedAt,
    },
  };
}

export function readStoredProjectContext(
  value: unknown,
): ReadProjectContext {
  if (value === null) {
    return {
      ok: true,
      revision: 0,
      savedAt: null,
      value: { answers: {}, notes: [], briefEdits: {}, acceptedAt: null },
    };
  }
  if (!isPlainObject(value)) {
    return { ok: false };
  }

  if (value.version === 1) {
    if (
      typeof value.revision !== "number" ||
      !Number.isSafeInteger(value.revision) ||
      value.revision < 1 ||
      typeof value.savedAt !== "string" ||
      !Number.isFinite(Date.parse(value.savedAt))
    ) {
      return { ok: false };
    }
    const parsed = parseProjectContextDraft({
      answers: value.answers,
      notes: value.notes,
      briefEdits: value.briefEdits,
      acceptedAt: value.acceptedAt,
    });
    if (!parsed.ok) {
      return { ok: false };
    }
    return {
      ok: true,
      revision: value.revision,
      savedAt: value.savedAt,
      value: parsed.value,
    };
  }

  const answers: Record<string, string> = {};
  const answerFields: Record<string, string> = {
    businessAndCustomerContext: "business-type",
    goalsAndExpectedOutcomes: "project-objective",
    targetTiming: "timing",
    materialsAndDependencies: "materials",
    additionalNotes: "additional-notes",
  };
  for (const [source, destination] of Object.entries(answerFields)) {
    const answer = value[source];
    if (typeof answer === "string") {
      answers[destination] = answer;
    }
  }
  if (isPlainObject(value.requirements)) {
    for (const [key, answer] of Object.entries(value.requirements)) {
      if (typeof answer === "string") {
        answers[key] = answer;
      }
    }
  }

  const briefEdits: Record<string, string> = {};
  if (typeof value.projectOverview === "string") {
    briefEdits["project-overview"] = value.projectOverview;
  }
  const notes = Array.isArray(value.consultationNotes)
    ? value.consultationNotes.filter(
        (note): note is string =>
          typeof note === "string" && note.length <= maxTextLength,
      )
    : [];
  const parsed = parseProjectContextDraft({
    answers,
    notes: notes.slice(0, maxNotes),
    briefEdits,
    acceptedAt: null,
  });
  if (!parsed.ok) {
    return { ok: false };
  }
  return { ok: true, revision: 0, savedAt: null, value: parsed.value };
}

export function createStoredProjectContext(
  draft: ProjectContextDraft,
  revision: number,
  savedAt: string,
): StoredProjectContext {
  return {
    version: 1,
    revision,
    savedAt,
    answers: draft.answers,
    notes: draft.notes,
    briefEdits: draft.briefEdits,
    acceptedAt: draft.acceptedAt,
  };
}

export function hasSameProjectContext(
  stored: ReadProjectContext,
  draft: ProjectContextDraft,
): boolean {
  return (
    stored.ok &&
    stableStringify(stored.value) === stableStringify(draft)
  );
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${stableStringify(record[key])}`,
    )
    .join(",")}}`;
}
