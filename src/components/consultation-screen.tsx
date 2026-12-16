"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  clearConsultationCreationKey,
  clearProjectDraft,
  createEmptyProjectDraft,
  getConsultationCreationKey,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
  type ProjectDraft,
  type ProjectMessage,
} from "@/lib/project-draft";
import { useProjectAutosave } from "@/lib/use-project-autosave";
import { createConsultationProject } from "@/lib/consultation-entry";
import {
  createBriefHref,
  createConsultationHref,
  formatPrice,
  type ServiceOption,
  type SelectableOffer,
} from "@/data/services";
import { createAuthHref } from "@/lib/auth-routes";
import type { Json } from "@/lib/supabase/database.types";

type ConsultationScreenProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
  projectId: string | null;
  initialContext: Json | null;
};

export function ConsultationScreen({
  service,
  packageOption,
  projectId,
  initialContext,
}: ConsultationScreenProps) {
  use(browser("Loading your saved consultation…"));
  const storageKey = getProjectDraftKey(service.id, packageOption.id);
  const legacyStorageKeys = getLegacyProjectDraftKeys(
    service.legacyIds,
    "legacyIds" in packageOption ? packageOption.legacyIds : undefined,
  );
  const [initialDraft] = useState(() =>
    (() => {
      try {
        return readProjectDraft(storageKey, legacyStorageKeys);
      } catch {
        return createEmptyProjectDraft(service.id, packageOption.id);
      }
    })(),
  );
  if (!projectId) {
    return (
      <ConsultationEntry
        packageOption={packageOption}
        service={service}
        storageKey={storageKey}
      />
    );
  }

  return (
    <ConsultationEditor
      fallbackDraft={initialDraft}
      initialContext={initialContext}
      packageOption={packageOption}
      projectId={projectId}
      service={service}
      storageKey={storageKey}
      legacyStorageKeys={legacyStorageKeys}
    />
  );
}

function ConsultationEntry({
  packageOption,
  service,
  storageKey,
}: {
  packageOption: SelectableOffer;
  service: ServiceOption;
  storageKey: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("Creating your saved consultation…");
  const [retry, setRetry] = useState(0);
  const inFlight = useRef(false);

  useEffect(() => {
    if (inFlight.current) return;
    inFlight.current = true;

    async function createConsultation() {
      try {
        const idempotencyKey = getConsultationCreationKey(storageKey);
        const result = await createConsultationProject(
          service,
          packageOption,
          idempotencyKey,
        );
        if (result.status === "unauthenticated") {
          router.push(
            createAuthHref(
              "/login",
              createConsultationHref(service.id, packageOption.id),
            ),
          );
          return;
        }
        if (result.status === "failed") {
          throw new Error(result.message);
        }

        router.replace(
          createConsultationHref(
            service.id,
            packageOption.id,
            result.projectId,
          ),
        );
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "The consultation could not be confirmed. Retry safely.",
        );
        inFlight.current = false;
      }
    }

    void createConsultation();
  }, [packageOption, retry, router, service, storageKey]);

  return (
    <section className="consultation-screen" aria-labelledby="consultation-title">
      <p className="screen-eyebrow">04 / SAVED CONSULTATION</p>
      <h1 id="consultation-title">Preparing your consultation.</h1>
      <p className="consultation-disclaimer" role="status">
        {message}
      </p>
      {message.startsWith("The consultation could not") ? (
        <button
          className="portal-button portal-button--primary"
          onClick={() => setRetry((value) => value + 1)}
          type="button"
        >
          Retry safely
        </button>
      ) : null}
    </section>
  );
}

function ConsultationEditor({
  fallbackDraft,
  initialContext,
  packageOption,
  projectId,
  service,
  storageKey,
  legacyStorageKeys,
}: {
  fallbackDraft: ProjectDraft;
  initialContext: Json | null;
  packageOption: SelectableOffer;
  projectId: string;
  service: ServiceOption;
  storageKey: string;
  legacyStorageKeys: string[];
}) {
  const {
    draft,
    setDraft,
    saveState,
    saveError,
    savedAt,
    retrySave,
    reloadSavedVersion,
  } = useProjectAutosave({
    projectId,
    initialContext,
    fallbackDraft,
  });
  const [input, setInput] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const legacyDraftCleared = useRef(false);

  useEffect(() => {
    try {
      clearConsultationCreationKey(storageKey);
    } catch {
      return;
    }
  }, [storageKey]);

  useEffect(() => {
    if (
      saveState !== "saved" ||
      !savedAt ||
      legacyDraftCleared.current
    ) {
      return;
    }
    try {
      clearProjectDraft(storageKey, legacyStorageKeys);
      legacyDraftCleared.current = true;
    } catch {
      // The server-confirmed project remains authoritative if local cleanup fails.
    }
  }, [legacyStorageKeys, saveState, savedAt, storageKey]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) {
      conversation.scrollTop = conversation.scrollHeight;
    }
  }, [draft.messages]);

  function handleSaveMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text) {
      return;
    }

    const now = Date.now();
    const message: ProjectMessage = {
      id: `${now}-${draft.messages.length}`,
      text,
      createdAt: now,
    };
    setDraft((current) => ({
      ...current,
      messages: [...current.messages, message],
    }));
    setInput("");
    setStatusMessage("Your note is queued for secure project autosave.");
  }

  function handleClearConversation() {
    setDraft((current) => ({ ...current, messages: [] }));
    setStatusMessage("Consultation notes cleared; the change will be autosaved.");
  }

  return (
    <section className="consultation-screen" aria-labelledby="consultation-title">
      <div className="consultation-heading">
        <div>
          <p className="screen-eyebrow">04 / WiZrd AI consultation</p>
          <h1 id="consultation-title">Tell us what you have in mind.</h1>
        </div>
        <Link
          className="portal-button portal-button--quiet"
          href={createBriefHref(service.id, packageOption.id, projectId)}
        >
          Review draft <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="consultation-layout">
        <aside className="consultation-context" aria-label="Selected project">
          <p className="consultation-context__eyebrow">YOUR SELECTION</p>
          <h2>{service.name}</h2>
          <div className="consultation-context__package">
            <span>{packageOption.name}</span>
            <strong>{formatPrice(packageOption.price)}</strong>
          </div>
          <p className="consultation-context__note">
            Use this space to capture your idea and any details that matter.
            You can review or change your notes before continuing.
          </p>
          <p className="consultation-context__status">
            <span aria-hidden="true" />
            AI CONNECTION NOT ACTIVE
          </p>
        </aside>

        <section className="consultation-chat" aria-label="Consultation notes">
          <header className="consultation-chat__header">
            <div>
              <p>WIZRD AI</p>
              <span>Consultation preview</span>
            </div>
            <button
              className="text-button"
              onClick={handleClearConversation}
              type="button"
            >
              Clear notes
            </button>
          </header>

          <div
            aria-label="Saved conversation notes"
            aria-live="polite"
            className="conversation-log"
            ref={conversationRef}
            role="log"
          >
            {draft.messages.length === 0 ? (
              <div className="conversation-empty">
                <span className="conversation-empty__signal" aria-hidden="true">
                  ✦
                </span>
                <p>Start with the idea you want to bring to life.</p>
                <span>
                  Add details over time. Your notes are saved to this consultation.
                </span>
              </div>
            ) : (
              draft.messages.map((message, index) => (
                <article className="conversation-note" key={message.id}>
                  <p>
                    YOUR NOTE <span>/{String(index + 1).padStart(2, "0")}</span>
                  </p>
                  <div>{message.text}</div>
                </article>
              ))
            )}
          </div>

          <form className="message-composer" onSubmit={handleSaveMessage}>
            <label className="visually-hidden" htmlFor="consultation-message">
              Add a project note
            </label>
            <textarea
              autoComplete="off"
              id="consultation-message"
              onChange={(event) => setInput(event.target.value)}
              placeholder="Describe your idea or add a project detail…"
              rows={2}
              value={input}
            />
            <button
              aria-label="Add consultation note"
              className="portal-button portal-button--primary"
              disabled={!input.trim()}
              type="submit"
            >
              Add note <span aria-hidden="true">↑</span>
            </button>
          </form>

          <p className="consultation-disclaimer" role="status">
            {saveState === "saving" ? (
              "Saving your consultation…"
            ) : saveState === "failed" ? (
              saveError ?? "Save failed. Your current edits are preserved on this device."
            ) : savedAt ? (
              `Saved ${new Intl.DateTimeFormat(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(savedAt))}. WiZrd AI is not connected; no response is generated.`
            ) : (
              statusMessage ??
              "Consultation saved. Add notes here; WiZrd AI is not connected and no response is generated."
            )}
          </p>
          {saveState === "failed" ? (
            <div className="consultation-save-actions">
              <button
                className="text-button"
                onClick={retrySave}
                type="button"
              >
                Retry save
              </button>
              <button
                className="text-button"
                onClick={() => void reloadSavedVersion()}
                type="button"
              >
                Reload saved version
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </section>
  );
}
