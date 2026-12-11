"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  clearProjectDraft,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
  writeProjectDraft,
  type ProjectMessage,
} from "@/lib/project-draft";
import {
  createBriefHref,
  formatPrice,
  type ServiceOption,
  type SelectableOffer,
} from "@/data/services";

type ConsultationScreenProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
};

const suggestedPrompts = [
  "What is it for, and who will use it?",
  "What should it do? Any key pages or modules?",
  "Any integrations, assets or design references?",
  "What timing or other requirements matter?",
];

export function ConsultationScreen({
  service,
  packageOption,
}: ConsultationScreenProps) {
  use(browser("Consultation notes are read from this browser session."));
  const storageKey = getProjectDraftKey(service.id, packageOption.id);
  const legacyStorageKeys = getLegacyProjectDraftKeys(
    service.legacyIds,
    "legacyIds" in packageOption ? packageOption.legacyIds : undefined,
  );
  const [initialDraft] = useState(() => {
    try {
      return {
        messages: readProjectDraft(storageKey, legacyStorageKeys).messages,
        error: null,
      };
    } catch (error) {
      return {
        messages: [],
        error:
          error instanceof Error
            ? error.message
            : "The local project draft could not be read.",
      };
    }
  });
  const [messages, setMessages] = useState<ProjectMessage[]>(initialDraft.messages);
  const [input, setInput] = useState("");
  const [storageError, setStorageError] = useState<string | null>(
    initialDraft.error,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) {
      conversation.scrollTop = conversation.scrollHeight;
    }
  }, [messages]);

  function handleSaveMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text) {
      return;
    }

    const now = Date.now();
    const nextMessages = [
      ...messages,
      {
        id: `${now}-${messages.length}`,
        text,
        createdAt: now,
      },
    ];
    setMessages(nextMessages);
    setInput("");
    setStatusMessage("Note saved in this browser session. It was not sent to WiZrd AI.");

    try {
      writeProjectDraft(storageKey, { messages: nextMessages });
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "This note could not be saved in this browser session.",
      );
    }
  }

  function handleClearConversation() {
    setMessages([]);
    setStatusMessage("Local consultation notes cleared.");

    try {
      clearProjectDraft(storageKey, legacyStorageKeys);
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "The local consultation notes could not be cleared.",
      );
    }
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
          href={createBriefHref(service.id, packageOption.id)}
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
            {messages.length === 0 ? (
              <div className="conversation-empty">
                <span className="conversation-empty__signal" aria-hidden="true">
                  ✦
                </span>
                <p>Start with the idea you want to bring to life.</p>
                <span>
                  Add details over time. Your notes stay in this browser session.
                </span>
              </div>
            ) : (
              messages.map((message, index) => (
                <article className="conversation-note" key={message.id}>
                  <p>
                    YOUR NOTE <span>/{String(index + 1).padStart(2, "0")}</span>
                  </p>
                  <div>{message.text}</div>
                </article>
              ))
            )}
          </div>

          <div className="consultation-prompts" aria-label="Ideas to consider">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() =>
                  setInput((current) =>
                    current.trim() ? `${current.trim()}\n${prompt} ` : `${prompt} `,
                  )
                }
                type="button"
              >
                {prompt}
              </button>
            ))}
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
              aria-label="Save message locally"
              className="portal-button portal-button--primary"
              disabled={!input.trim()}
              type="submit"
            >
              Save note <span aria-hidden="true">↑</span>
            </button>
          </form>

          <p className="consultation-disclaimer" role="status">
            {storageError ??
              statusMessage ??
              "WiZrd AI is not connected. Notes are saved locally and no response is generated or sent."}
          </p>
        </section>
      </div>
    </section>
  );
}
