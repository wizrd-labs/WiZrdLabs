"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  clearProjectDraft,
  createEmptyProjectDraft,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
  type ProjectDraft,
} from "@/lib/project-draft";
import {
  catalogueVersion,
  createBriefHref,
  formatPrice,
  type ServiceOption,
  type SelectableOffer,
} from "@/data/services";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import {
  chooseWaitingMessage,
  createAIMessageId,
  createConsultationOpeningMessage,
  createConsultationSelectionContext,
  createRelevantCatalogueContext,
  createWizrdRequestBody,
  getMessagesForAIResponseRetry,
  isPendingConsultationInitiation,
  invokeWizrdFunction,
  loadSavedConversations,
  loadSavedMessages,
  startConsultationOnce,
  WizrdRequestError,
  type AIConversationMessage,
  type SavedConversation,
} from "@/lib/ai/wizrd-function";

type ConsultationScreenProps = {
  initiationId: string | null;
  service: ServiceOption;
  packageOption: SelectableOffer;
};

function createConsultationContext(
  draft: ProjectDraft,
  service: ServiceOption,
  offer: SelectableOffer,
): Json {
  return {
    ...createConsultationSelectionContext(service, offer),
    answers: draft.answers,
    notes: draft.messages.map((message) => message.text),
    briefEdits: draft.briefEdits,
    accepted_at: draft.acceptedAt
      ? new Date(draft.acceptedAt).toISOString()
      : null,
  };
}

export function ConsultationScreen({
  initiationId,
  service,
  packageOption,
}: ConsultationScreenProps) {
  use(browser("Consultation notes are read from this browser session."));
  const storageKey = getProjectDraftKey(service.id, packageOption.id);
  const legacyStorageKeys = getLegacyProjectDraftKeys(
    service.legacyIds,
    "legacyIds" in packageOption ? packageOption.legacyIds : undefined,
  );
  const [initialDraft] = useState<{
    draft: ProjectDraft;
    error: string | null;
  }>(() => {
    try {
      return {
        draft: readProjectDraft(storageKey, legacyStorageKeys),
        error: null,
      };
    } catch (error) {
      return {
        draft: createEmptyProjectDraft(service.id, packageOption.id),
        error:
          error instanceof Error
            ? error.message
            : "The local project draft could not be read.",
      };
    }
  });
  const [draft, setDraft] = useState<ProjectDraft>(initialDraft.draft);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState<AIConversationMessage[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [accountStatus, setAccountStatus] = useState<
    "checking" | "guest" | "signed-in"
  >("checking");
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(
    null,
  );
  const [waitingMessage, setWaitingMessage] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(
    initialDraft.error,
  );
  const [supabase] = useState(() => createClient());
  const conversationRef = useRef<HTMLDivElement>(null);
  const aiRequestController = useRef<AbortController | null>(null);
  const previousWaitingMessage = useRef<string | null>(null);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) {
      conversation.scrollTop = conversation.scrollHeight;
    }
  }, [aiMessages, aiLoading, draft.messages]);

  useEffect(() => {
    let active = true;

    async function loadAccountConversation() {
      if (!supabase) {
        setAccountStatus("guest");
        setConversationsLoading(false);
        return;
      }

      let sessionResult: Awaited<ReturnType<typeof supabase.auth.getSession>>;
      try {
        sessionResult = await supabase.auth.getSession();
      } catch {
        if (!active) return;
        setAccountStatus("guest");
        setConversationError(
          "Saved conversations could not be checked. You can still chat as a guest.",
        );
        setConversationsLoading(false);
        return;
      }
      const { data: sessionData, error: sessionError } = sessionResult;
      if (!active) return;
      if (sessionError) {
        setAccountStatus("guest");
        setConversationError(
          "Saved conversations could not be checked. You can still chat as a guest.",
        );
        setConversationsLoading(false);
        return;
      }
      if (!sessionData.session) {
        setAccountStatus("guest");
        setConversationsLoading(false);
        return;
      }

      let userResult: Awaited<ReturnType<typeof supabase.auth.getUser>>;
      try {
        userResult = await supabase.auth.getUser();
      } catch {
        if (!active) return;
        setAccountStatus("guest");
        setConversationError(
          "Saved conversations could not be verified. You can still chat as a guest.",
        );
        setConversationsLoading(false);
        return;
      }
      const {
        data: { user },
        error: userError,
      } = userResult;
      if (!active) return;
      if (userError || !user) {
        setAccountStatus("guest");
        setConversationError(
          "Saved conversations could not be verified. You can still chat as a guest.",
        );
        setConversationsLoading(false);
        return;
      }

      setAccountStatus("signed-in");
      try {
        const savedConversations = await loadSavedConversations(supabase);
        if (!active) return;
        setConversations(savedConversations);
        const mostRecent = savedConversations[0];
        let isPendingStart = false;
        if (initiationId) {
          try {
            isPendingStart = isPendingConsultationInitiation(
              initiationId,
              window.sessionStorage,
            );
          } catch {
            isPendingStart = false;
          }
        }
        if (mostRecent && !isPendingStart) {
          setActiveConversationId(mostRecent.id);
          setConversationLoading(true);
          const savedMessages = await loadSavedMessages(
            supabase,
            mostRecent.id,
          );
          if (active) setAiMessages(savedMessages);
        }
      } catch {
        if (active) {
          setConversationError(
            "Saved conversations could not be loaded. You can start a new conversation or retry.",
          );
        }
      } finally {
        if (active) {
          setConversationsLoading(false);
          setConversationLoading(false);
        }
      }
    }

    void loadAccountConversation();
    return () => {
      active = false;
      aiRequestController.current?.abort();
    };
  }, [initiationId, supabase]);

  function handleClearProjectNotes() {
    try {
      const nextDraft = clearProjectDraft(storageKey, legacyStorageKeys);
      setDraft(nextDraft);
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "The local consultation notes could not be cleared.",
      );
    }
  }

  const requestAssistant = useCallback(
    async (
      messages: AIConversationMessage[],
      startNewConversation = false,
    ) => {
      const submittedMessage = messages.at(-1);
      if (!submittedMessage || submittedMessage.role !== "user") return;
      if (!supabase) {
        setAiError("WiZrd is temporarily unavailable. Please try again later.");
        return;
      }

      const controller = new AbortController();
      aiRequestController.current = controller;
      setAiError(null);
      setAiLoading(true);
      const nextWaitingMessage = chooseWaitingMessage(
        submittedMessage.content,
        previousWaitingMessage.current,
      );
      previousWaitingMessage.current = nextWaitingMessage;
      setWaitingMessage(nextWaitingMessage);
      const requestConversationId = startNewConversation
        ? null
        : activeConversationId;

      try {
        const body = createWizrdRequestBody({
          message: submittedMessage.content,
          conversationId: requestConversationId,
          isSignedIn: accountStatus === "signed-in",
          previousMessages: messages.slice(0, -1),
          catalogueContext: createRelevantCatalogueContext(
            catalogueVersion,
            service,
            packageOption,
          ),
          consultationContext: createConsultationContext(
            draft,
            service,
            packageOption,
          ),
        });
        const response = await invokeWizrdFunction(
          supabase,
          body,
          controller.signal,
        );
        if (
          accountStatus === "signed-in" &&
          (!response.persisted ||
            !response.conversationId ||
            (requestConversationId !== null &&
              response.conversationId !== requestConversationId))
        ) {
          throw new WizrdRequestError("conversation_save_failed");
        }

        if (aiRequestController.current !== controller) return;
        if (accountStatus === "signed-in" && response.conversationId) {
          setActiveConversationId(response.conversationId);
          try {
            setConversations(await loadSavedConversations(supabase));
            setConversationError(null);
          } catch {
            setConversationError(
              "WiZrd replied, but the conversation list could not be refreshed.",
            );
          }
        }
        setAiMessages([
          ...messages,
          {
            id: createAIMessageId(),
            role: "assistant",
            content: response.reply,
          },
        ]);
      } catch (error) {
        if (aiRequestController.current !== controller) return;
        setAiError(
          controller.signal.aborted
            ? "Response stopped. You can retry it."
            : error instanceof Error
              ? error.message
              : "WiZrd encountered an unexpected error. Please try again.",
        );
      } finally {
        if (aiRequestController.current === controller) {
          aiRequestController.current = null;
          setAiLoading(false);
          setWaitingMessage(null);
        }
      }
    },
    [accountStatus, activeConversationId, draft, packageOption, service, supabase],
  );

  useEffect(() => {
    if (
      !initiationId ||
      accountStatus === "checking" ||
      conversationsLoading ||
      conversationLoading
    ) {
      return;
    }

    void Promise.resolve().then(() => {
      try {
        startConsultationOnce(
          initiationId,
          window.sessionStorage,
          () => {
            const openingMessage: AIConversationMessage = {
              id: createAIMessageId(),
              role: "user",
              content: createConsultationOpeningMessage(
                service.name,
                packageOption.name,
                packageOption.kind,
              ),
            };
            const messages = [openingMessage];
            setActiveConversationId(null);
            setAiMessages(messages);
            setAiInput("");
            setAiError(null);
            void requestAssistant(messages, true);
          },
        );
      } catch {
        setAiError(
          "This consultation could not be started safely. Please return to the package and try again.",
        );
      }
    });
  }, [
    accountStatus,
    conversationLoading,
    conversationsLoading,
    initiationId,
    packageOption.kind,
    packageOption.name,
    requestAssistant,
    service.name,
  ]);

  function handleSendAIMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = aiInput.trim();
    if (
      !text ||
      aiLoading ||
      aiError ||
      accountStatus === "checking" ||
      conversationsLoading ||
      conversationLoading
    ) {
      return;
    }

    const nextMessages = [
      ...aiMessages,
      { id: createAIMessageId(), role: "user" as const, content: text },
    ];
    setAiMessages(nextMessages);
    setAiInput("");
    void requestAssistant(nextMessages);
  }

  function handleRetryAIResponse() {
    if (aiLoading) return;
    const messages = getMessagesForAIResponseRetry(aiMessages);
    if (!messages) return;
    void requestAssistant(messages);
  }

  function handleClearAIConversation() {
    aiRequestController.current?.abort();
    aiRequestController.current = null;
    setAiMessages([]);
    setAiError(null);
    setAiLoading(false);
    setWaitingMessage(null);
    setActiveConversationId(null);
    setConversationError(null);
  }

  async function handleSelectConversation(conversationId: string) {
    if (!supabase || aiLoading || conversationLoading) return;
    aiRequestController.current?.abort();
    setConversationLoading(true);
    setConversationError(null);
    setActiveConversationId(conversationId);
    try {
      setAiMessages(await loadSavedMessages(supabase, conversationId));
      setAiError(null);
    } catch {
      setConversationError(
        "This saved conversation could not be loaded. Please try again.",
      );
    } finally {
      setConversationLoading(false);
    }
  }

  return (
    <section className="consultation-screen" aria-labelledby="consultation-title">
      <div className="consultation-heading">
        <div>
          <p className="screen-eyebrow">04 / WiZrd consultation</p>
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
            WIZRD / BUSINESS CONSULTANT
          </p>
          <p className="consultation-ai-privacy">
            Use fictional or non-sensitive information. Guest conversations
            stay in this page&apos;s memory; signed-in conversations are saved
            to your account. Project notes remain separate.
          </p>
        </aside>

        <section className="consultation-chat" aria-label="WiZrd consultation">
          <header className="consultation-chat__header">
            <div>
              <p>WIZRD</p>
              <span>Your Business &amp; Digital Solutions Consultant</span>
            </div>
            <div className="consultation-chat__actions">
              {aiLoading ? (
                <button
                  className="text-button"
                  onClick={() => aiRequestController.current?.abort()}
                  type="button"
                >
                  Stop response
                </button>
              ) : null}
              <button
                className="text-button"
                onClick={handleClearAIConversation}
                type="button"
              >
                New conversation
              </button>
              <button
                className="text-button"
                onClick={handleClearProjectNotes}
                type="button"
              >
                Clear notes
              </button>
            </div>
          </header>

          {accountStatus === "signed-in" ? (
            <nav aria-label="Saved conversations" className="conversation-history">
              <p>YOUR CONVERSATIONS</p>
              {conversationsLoading ? (
                <span role="status">Loading saved conversations…</span>
              ) : conversations.length ? (
                conversations.map((conversation, index) => (
                  <button
                    aria-current={
                      activeConversationId === conversation.id
                        ? "true"
                        : undefined
                    }
                    className="text-button"
                    disabled={aiLoading || conversationLoading}
                    key={conversation.id}
                    onClick={() =>
                      void handleSelectConversation(conversation.id)
                    }
                    type="button"
                  >
                    {conversation.title || `Conversation ${index + 1}`}
                  </button>
                ))
              ) : (
                <span>No saved conversations yet.</span>
              )}
            </nav>
          ) : null}
          {conversationError ? (
            <p className="consultation-ai-error" role="status">
              {conversationError}
            </p>
          ) : null}

          <div
            aria-label="WiZrd conversation"
            aria-live="polite"
            className="conversation-log"
            ref={conversationRef}
            role="log"
          >
            {aiMessages.length === 0 ? (
              <div className="conversation-empty">
                <span className="conversation-empty__signal" aria-hidden="true">
                  ✦
                </span>
                <p>Tell WiZrd about the business goal you want to achieve.</p>
                <span>
                  Ask about requirements, suitable services, packages, scope,
                  or your project brief.
                </span>
              </div>
            ) : (
              aiMessages.map((message, index) => (
                <article
                  className={`conversation-note conversation-note--${message.role}`}
                  key={message.id}
                >
                  <p>
                    {message.role === "user" ? "YOU" : "WIZRD"}{" "}
                    <span>/{String(index + 1).padStart(2, "0")}</span>
                  </p>
                  <div>{message.content}</div>
                </article>
              ))
            )}
            {aiLoading ? (
              <p className="consultation-ai-typing" role="status">
                {waitingMessage}
              </p>
            ) : null}
            {draft.messages.length > 0 ? (
              <section
                aria-label="Project notes saved in this browser session"
                className="consultation-saved-notes"
              >
                <h2>Project notes · saved in this browser session</h2>
                {draft.messages.map((message, index) => (
                  <article className="conversation-note" key={message.id}>
                    <p>
                      YOUR NOTE{" "}
                      <span>/{String(index + 1).padStart(2, "0")}</span>
                    </p>
                    <div>{message.text}</div>
                  </article>
                ))}
              </section>
            ) : null}
          </div>

          <form className="message-composer" onSubmit={handleSendAIMessage}>
            <label className="visually-hidden" htmlFor="consultation-message">
              Message WiZrd
            </label>
            <textarea
              autoComplete="off"
              disabled={
                aiLoading ||
                Boolean(aiError) ||
                accountStatus === "checking" ||
                conversationsLoading ||
                conversationLoading
              }
              id="consultation-message"
              maxLength={4000}
              onChange={(event) => setAiInput(event.target.value)}
              placeholder="Describe your business goal or ask a question…"
              rows={2}
              value={aiInput}
            />
            <button
              className="portal-button portal-button--primary"
              disabled={
                !aiInput.trim() ||
                aiLoading ||
                Boolean(aiError) ||
                accountStatus === "checking" ||
                conversationsLoading ||
                conversationLoading
              }
              type="submit"
            >
              Send to WiZrd <span aria-hidden="true">↑</span>
            </button>
          </form>

          {aiError ? (
            <div className="consultation-ai-error" role="alert">
              <span>{aiError}</span>
              {aiMessages.some((message) => message.role === "user") ? (
                <button
                  className="text-button"
                  onClick={handleRetryAIResponse}
                  type="button"
                >
                  Retry response
                </button>
              ) : null}
            </div>
          ) : null}

          {storageError ? (
            <p className="consultation-disclaimer" role="alert">
              {storageError}
            </p>
          ) : null}
        </section>
      </div>
    </section>
  );
}
