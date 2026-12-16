"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  parseProjectContextDraft,
  readStoredProjectContext,
  type ProjectContextDraft,
} from "@/lib/project-context";
import {
  isLatestAutosaveResult,
  saveProjectContext,
} from "@/lib/project-autosave";
import type { ProjectDraft } from "@/lib/project-draft";

type SaveState = "saved" | "saving" | "failed";
type LocalProjectDraft = {
  projectId: string;
  baseRevision: number;
  context: ProjectContextDraft;
};

type UseProjectAutosaveOptions = {
  projectId: string;
  initialContext: unknown;
  fallbackDraft: ProjectDraft;
};

function contextFromDraft(draft: ProjectDraft): ProjectContextDraft {
  return {
    answers: draft.answers,
    notes: draft.messages.map((message) => message.text),
    briefEdits: draft.briefEdits,
    acceptedAt: draft.acceptedAt ?? null,
  };
}

function draftFromContext(
  context: ProjectContextDraft,
  fallback: ProjectDraft,
): ProjectDraft {
  return {
    ...fallback,
    answers: context.answers,
    messages: context.notes.map((text, index) => ({
      id: `saved-note-${index}`,
      text,
      createdAt: index,
    })),
    briefEdits: context.briefEdits,
    acceptedAt: context.acceptedAt ?? undefined,
    idempotencyKey: undefined,
  };
}

function localStorageKey(projectId: string): string {
  return `wizrd-labs:project-autosave:v1:${projectId}`;
}

function readLocalDraft(projectId: string): LocalProjectDraft | null {
  try {
    const serialized = window.localStorage.getItem(localStorageKey(projectId));
    if (!serialized) return null;
    const value: unknown = JSON.parse(serialized);
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value) ||
      !("projectId" in value) ||
      value.projectId !== projectId ||
      !("baseRevision" in value) ||
      typeof value.baseRevision !== "number" ||
      !Number.isSafeInteger(value.baseRevision) ||
      !("context" in value)
    ) {
      return null;
    }
    const parsed = parseProjectContextDraft(value.context);
    if (!parsed.ok) return null;
    return {
      projectId,
      baseRevision: value.baseRevision,
      context: parsed.value,
    };
  } catch {
    return null;
  }
}

function writeLocalDraft(
  projectId: string,
  baseRevision: number,
  context: ProjectContextDraft,
): boolean {
  try {
    const localDraft: LocalProjectDraft = {
      projectId,
      baseRevision,
      context,
    };
    window.localStorage.setItem(
      localStorageKey(projectId),
      JSON.stringify(localDraft),
    );
    return true;
  } catch {
    return false;
  }
}

function clearLocalDraft(projectId: string): void {
  window.localStorage.removeItem(localStorageKey(projectId));
}

function sameContext(left: ProjectContextDraft, right: ProjectContextDraft) {
  const stable = (value: unknown): string => {
    if (value === null || typeof value !== "object") {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return `[${value.map(stable).join(",")}]`;
    }
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(record[key])}`)
      .join(",")}}`;
  };
  return stable(left) === stable(right);
}

function initializeDraft({
  projectId,
  initialContext,
  fallbackDraft,
}: UseProjectAutosaveOptions): {
  draft: ProjectDraft;
  revision: number;
  savedAt: string | null;
  dirty: boolean;
  conflict: boolean;
} {
  const stored = readStoredProjectContext(initialContext);
  const serverContext = stored.ok
    ? stored.value
    : contextFromDraft(fallbackDraft);
  const local = readLocalDraft(projectId);

  if (local && stored.ok && !sameContext(local.context, serverContext)) {
    if (local.baseRevision === stored.revision) {
      return {
        draft: draftFromContext(local.context, fallbackDraft),
        revision: stored.revision,
        savedAt: stored.savedAt,
        dirty: true,
        conflict: false,
      };
    }
    if (local.baseRevision < stored.revision) {
      return {
        draft: draftFromContext(local.context, fallbackDraft),
        revision: stored.revision,
        savedAt: stored.savedAt,
        dirty: true,
        conflict: true,
      };
    }
  }

  const fallbackContext = contextFromDraft(fallbackDraft);
  const serverHasContent =
    (stored.ok && stored.revision > 0) ||
    Object.keys(serverContext.answers).length > 0 ||
    Object.keys(serverContext.briefEdits).length > 0 ||
    serverContext.notes.length > 0 ||
    serverContext.acceptedAt !== null;
  if (local && stored.ok && sameContext(local.context, serverContext)) {
    try {
      clearLocalDraft(projectId);
    } catch {
      // The confirmed server version remains authoritative if local cleanup fails.
    }
  }

  return {
    draft: draftFromContext(
      serverHasContent ? serverContext : fallbackContext,
      fallbackDraft,
    ),
    revision: stored.ok ? stored.revision : 0,
    savedAt: stored.ok ? stored.savedAt : null,
    dirty: !serverHasContent &&
      (Object.keys(fallbackContext.answers).length > 0 ||
        Object.keys(fallbackContext.briefEdits).length > 0 ||
      fallbackContext.notes.length > 0 ||
      fallbackContext.acceptedAt !== null),
    conflict: false,
  };
}

export function useProjectAutosave({
  projectId,
  initialContext,
  fallbackDraft,
}: UseProjectAutosaveOptions): {
  draft: ProjectDraft;
  setDraft: Dispatch<SetStateAction<ProjectDraft>>;
  saveState: SaveState;
  saveError: string | null;
  savedAt: string | null;
  hasUnsavedChanges: boolean;
  retrySave: () => void;
  reloadSavedVersion: () => Promise<void>;
} {
  const [initial] = useState(() =>
    initializeDraft({ projectId, initialContext, fallbackDraft }),
  );
  const [draft, setDraftState] = useState(initial.draft);
  const draftRef = useRef(initial.draft);
  const revisionRef = useRef(initial.revision);
  const sequenceRef = useRef(0);
  const dirtyRef = useRef(initial.dirty);
  const conflictRef = useRef(initial.conflict);
  const inFlightRef = useRef(false);
  const queuedRef = useRef(false);
  const localRecoveryAvailableRef = useRef(true);
  const [saveEpoch, setSaveEpoch] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>(
    initial.conflict ? "failed" : initial.dirty ? "saving" : "saved",
  );
  const [saveError, setSaveError] = useState<string | null>(
    initial.conflict
      ? "A newer version is already saved on another device. Your local edits are preserved; reload the saved version before continuing."
      : null,
  );
  const [savedAt, setSavedAt] = useState(initial.savedAt);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(initial.dirty);

  const persist = useCallback(async () => {
    if (conflictRef.current || !dirtyRef.current) return;
    if (inFlightRef.current) {
      queuedRef.current = true;
      return;
    }

    inFlightRef.current = true;
    queuedRef.current = false;
    const requestSequence = sequenceRef.current;
    const requestDraft = draftRef.current;
    const context = contextFromDraft(requestDraft);
    setSaveState("saving");
    setSaveError(null);
    const result = await saveProjectContext(
      projectId,
      revisionRef.current,
      context,
    );

    if (!result.ok) {
      conflictRef.current = result.status === 409;
      setSaveState("failed");
      setSaveError(
        localRecoveryAvailableRef.current
          ? result.message
          : "The save failed and this device could not keep a recovery copy. Your edits remain on this page; keep it open while retrying.",
      );
      inFlightRef.current = false;
      queuedRef.current = false;
      return;
    }

    revisionRef.current = result.revision;
    setSavedAt(result.savedAt);
    if (isLatestAutosaveResult(requestSequence, sequenceRef.current)) {
      dirtyRef.current = false;
      setHasUnsavedChanges(false);
      setSaveState("saved");
      try {
        clearLocalDraft(projectId);
      } catch {
        setSaveError("Your work is saved, but this device could not clear its local recovery copy.");
      }
    } else {
      const currentContext = contextFromDraft(draftRef.current);
      dirtyRef.current = true;
      setHasUnsavedChanges(true);
      localRecoveryAvailableRef.current = writeLocalDraft(
        projectId,
        revisionRef.current,
        currentContext,
      );
      queuedRef.current = true;
    }

    inFlightRef.current = false;
    if (queuedRef.current) {
      queuedRef.current = false;
      setSaveEpoch((epoch) => epoch + 1);
    }
  }, [projectId]);

  const setDraft: Dispatch<SetStateAction<ProjectDraft>> = useCallback(
    (action) => {
      const nextDraft =
        typeof action === "function" ? action(draftRef.current) : action;
      draftRef.current = nextDraft;
      sequenceRef.current += 1;
      dirtyRef.current = true;
      setHasUnsavedChanges(true);
      setDraftState(nextDraft);
      setSaveState("saving");
      setSaveError(null);
      localRecoveryAvailableRef.current = writeLocalDraft(
        projectId,
        revisionRef.current,
        contextFromDraft(nextDraft),
      );
    },
    [projectId],
  );

  useEffect(() => {
    if (!dirtyRef.current || conflictRef.current) return;
    localRecoveryAvailableRef.current = writeLocalDraft(
      projectId,
      revisionRef.current,
      contextFromDraft(draftRef.current),
    );
    const timeout = window.setTimeout(() => void persist(), 700);
    return () => window.clearTimeout(timeout);
  }, [draft, persist, projectId, saveEpoch]);

  useEffect(() => {
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const warnBeforeClientNavigation = (event: MouseEvent) => {
      if (!dirtyRef.current || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.hasAttribute("download")
      ) {
        return;
      }
      if (
        !window.confirm(
          "Your consultation has unsaved changes. Leave without waiting for the server save?",
        )
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    document.addEventListener("click", warnBeforeClientNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeaving);
      document.removeEventListener("click", warnBeforeClientNavigation, true);
    };
  }, []);

  const retrySave = useCallback(() => {
    if (conflictRef.current) return;
    dirtyRef.current = true;
    setHasUnsavedChanges(true);
    void persist();
  }, [persist]);

  const reloadSavedVersion = useCallback(async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/context`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        setSaveError("The last saved version could not be reloaded.");
        return;
      }
      const body: unknown = await response.json();
      if (
        typeof body !== "object" ||
        body === null ||
        !("context" in body) ||
        !("updatedAt" in body) ||
        typeof body.updatedAt !== "string"
      ) {
        setSaveError("The last saved version could not be confirmed.");
        return;
      }
      const stored = readStoredProjectContext(body.context);
      if (!stored.ok) {
        setSaveError("The saved project context is malformed and could not be loaded.");
        return;
      }
      const reloadedDraft = draftFromContext(stored.value, draftRef.current);
      revisionRef.current = stored.revision;
      sequenceRef.current += 1;
      dirtyRef.current = false;
      conflictRef.current = false;
      draftRef.current = reloadedDraft;
      setDraftState(reloadedDraft);
      setHasUnsavedChanges(false);
      setSavedAt(stored.savedAt);
      setSaveState("saved");
      setSaveError(null);
      clearLocalDraft(projectId);
    } catch {
      setSaveError("The last saved version could not be reloaded.");
    }
  }, [projectId]);

  return {
    draft,
    setDraft,
    saveState,
    saveError,
    savedAt,
    hasUnsavedChanges,
    retrySave,
    reloadSavedVersion,
  };
}
