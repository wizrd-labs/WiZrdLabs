import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  SelectableOffer,
  ServiceOption,
} from "@/data/catalogue";
import type { Database, Json } from "@/lib/supabase/database.types";

export type AIConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type SavedConversation = {
  id: string;
  title: string | null;
  updatedAt: string | null;
};

let localMessageIdCounter = 0;
const consultationInitiationPrefix = "wizrd:consultation-initiation:";
const consultationInitiationIdPattern = /^[a-z0-9-]{1,120}$/i;

export function createAIMessageId(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  if (typeof cryptoApi?.getRandomValues === "function") {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
  }

  localMessageIdCounter += 1;
  return `message-${Date.now().toString(36)}-${localMessageIdCounter.toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createConsultationInitiationId(): string {
  return `init-${createAIMessageId()}`;
}

type ConsultationInitiationStorage = Pick<Storage, "getItem" | "setItem">;

function getConsultationInitiationKey(id: string): string {
  if (!isConsultationInitiationId(id)) {
    throw new Error("The consultation start link is invalid.");
  }
  return `${consultationInitiationPrefix}${id}`;
}

export function isConsultationInitiationId(
  value: string | null,
): value is string {
  return value !== null && consultationInitiationIdPattern.test(value);
}

export function registerConsultationInitiation(
  id: string,
  storage: ConsultationInitiationStorage,
): void {
  const key = getConsultationInitiationKey(id);
  if (storage.getItem(key) !== null) {
    throw new Error("This consultation has already been started.");
  }
  storage.setItem(key, "pending");
}

export function claimConsultationInitiation(
  id: string,
  storage: ConsultationInitiationStorage,
): boolean {
  const key = getConsultationInitiationKey(id);
  if (storage.getItem(key) !== "pending") {
    return false;
  }
  storage.setItem(key, "claimed");
  return true;
}

export function isPendingConsultationInitiation(
  id: string | null,
  storage: Pick<Storage, "getItem">,
): boolean {
  return id !== null && storage.getItem(getConsultationInitiationKey(id)) === "pending";
}

export function startConsultationOnce(
  id: string,
  storage: ConsultationInitiationStorage,
  start: () => void,
): boolean {
  if (!claimConsultationInitiation(id, storage)) {
    return false;
  }
  start();
  return true;
}

export function createConsultationOpeningMessage(
  serviceName: string,
  offerName: string,
  offerType: SelectableOffer["kind"],
): string {
  const offerLabel = offerType === "package" ? "package" : "offer";
  return `I'd like to discuss the ${offerName} ${offerLabel} under ${serviceName}. Please help me understand how it fits my needs and guide me through the next steps.`;
}

export function getMessagesForAIResponseRetry(
  messages: AIConversationMessage[],
): AIConversationMessage[] | null {
  const lastUserIndex = messages.findLastIndex(
    (message) => message.role === "user",
  );
  return lastUserIndex < 0 ? null : messages.slice(0, lastUserIndex + 1);
}

type WizrdRequestOptions = {
  message: string;
  conversationId: string | null;
  isSignedIn: boolean;
  previousMessages: AIConversationMessage[];
  catalogueContext: Json;
  consultationContext: Json;
};

const guestHistoryLimit = 15;
const guestHistoryCharacterLimit = 20_000;
const catalogueContextCharacterLimit = 12_000;
const consultationContextCharacterLimit = 6_000;
const requestByteLimit = 40_000;

type WizrdErrorCode =
  | "request_too_large"
  | "rate_limited"
  | "provider_unavailable"
  | "conversation_save_failed"
  | "unexpected_server_failure";

const errorMessages: Record<WizrdErrorCode, string> = {
  request_too_large:
    "This message or consultation is too large to send safely. Shorten the message or some consultation notes, then try again.",
  rate_limited:
    "WiZrd is receiving too many requests right now. Please wait a moment and try again.",
  provider_unavailable:
    "WiZrd is temporarily unavailable. Please try again shortly.",
  conversation_save_failed:
    "WiZrd replied, but your conversation could not be saved. Please retry.",
  unexpected_server_failure:
    "WiZrd encountered an unexpected error. Please try again.",
};

export class WizrdRequestError extends Error {
  constructor(
    readonly code: WizrdErrorCode,
    readonly status: number | null = null,
    message = errorMessages[code],
  ) {
    super(message);
    this.name = "WizrdRequestError";
  }
}

export function createRelevantCatalogueContext(
  version: string,
  service: ServiceOption,
  offer: SelectableOffer,
): Json {
  return {
    catalogue_version: version,
    service: {
      key: service.id,
      id: service.id,
      name: service.name,
      category_id: service.categoryId,
      commercial_terms: {
        source_text: service.commercialTerms.sourceText,
        statements: service.commercialTerms.statements.map((statement) => ({
          text: statement.text,
          tags: [...statement.tags],
        })),
      },
    },
    offer: {
      key: offer.id,
      id: offer.id,
      type: offer.kind,
      name: offer.name,
      price: { ...offer.price },
      scope: offer.scope.map((statement) => ({
        text: statement.text,
        tags: [...statement.tags],
      })),
      timeline: offer.timeline,
      revision_allowance: offer.revisionAllowance,
      support_period: offer.supportPeriod,
    },
  };
}

export function createConsultationSelectionContext(
  service: ServiceOption,
  offer: SelectableOffer,
): Record<string, Json> {
  const selection = {
    service_key: service.id,
    service_name: service.name,
    offer_key: offer.id,
    offer_name: offer.name,
    offer_type: offer.kind,
  };
  return {
    selection: {
      service_id: service.id,
      service_key: service.id,
      service_name: service.name,
      offer_id: offer.id,
      offer_key: offer.id,
      offer_name: offer.name,
      offer_type: offer.kind,
    },
    selected_offer: selection,
  };
}

function serializedCharacterLength(value: Json): number {
  return JSON.stringify(value).length;
}

function validateContextSizes(
  catalogueContext: Json,
  consultationContext: Json,
): void {
  if (
    serializedCharacterLength(catalogueContext) >=
      catalogueContextCharacterLimit ||
    serializedCharacterLength(consultationContext) >=
      consultationContextCharacterLimit
  ) {
    throw new WizrdRequestError("request_too_large");
  }
}

function limitGuestHistory(
  messages: AIConversationMessage[],
): Array<{ role: AIConversationMessage["role"]; content: string }> {
  const history = messages
    .slice(-guestHistoryLimit)
    .map(({ role, content }) => ({ role, content }));

  while (
    history.length > 0 &&
    JSON.stringify(history).length > guestHistoryCharacterLimit
  ) {
    history.shift();
  }
  return history;
}

function validateRequestSize(body: Record<string, Json>): void {
  if (new TextEncoder().encode(JSON.stringify(body)).byteLength >= requestByteLimit) {
    throw new WizrdRequestError("request_too_large");
  }
}

function getSafeErrorCode(value: unknown): WizrdErrorCode | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const code = record.code ?? record.error_code;
  switch (code) {
    case "request_too_large":
    case "payload_too_large":
      return "request_too_large";
    case "rate_limited":
      return "rate_limited";
    case "provider_unavailable":
    case "provider_error":
      return "provider_unavailable";
    case "conversation_save_failed":
    case "save_failed":
      return "conversation_save_failed";
    default:
      return null;
  }
}

async function getFunctionFailure(error: unknown): Promise<WizrdRequestError> {
  const context =
    typeof error === "object" && error !== null && "context" in error
      ? error.context
      : null;
  let status =
    typeof context === "object" &&
    context !== null &&
    "status" in context &&
    typeof context.status === "number"
      ? context.status
      : null;
  let safeCode: string | null = null;

  if (typeof Response !== "undefined" && context instanceof Response) {
    status = context.status;
    try {
      safeCode = getSafeErrorCode(await context.clone().json());
    } catch {
      safeCode = null;
    }
  }

  const code: WizrdErrorCode =
    safeCode === "rate_limited" || status === 429
      ? "rate_limited"
      : safeCode === "request_too_large" ||
          safeCode === "payload_too_large" ||
          status === 413
        ? "request_too_large"
        : safeCode === "conversation_save_failed" ||
            safeCode === "save_failed"
          ? "conversation_save_failed"
          : safeCode === "provider_unavailable" ||
              safeCode === "provider_error" ||
              status === 502 ||
              status === 503 ||
              status === 504
            ? "provider_unavailable"
            : "unexpected_server_failure";

  if (process.env.NODE_ENV === "development") {
    console.warn("[WiZrd] Function request failed", {
      status,
      code,
    });
  }

  return new WizrdRequestError(code, status);
}

const waitingMessages = {
  question: [
    "Great question. Give me a second.",
    "Let me look at that properly.",
    "There's a useful distinction here. One moment.",
  ],
  statement: [
    "I see your point. Let me build on it.",
    "That's an interesting direction. One moment.",
    "I understand what you're getting at. Let me put this together.",
  ],
  recommendation: [
    "Let's look at the options.",
    "Let me weigh this up.",
    "Alright, let's work through it.",
  ],
} as const;

export function createWizrdRequestBody({
  message,
  conversationId,
  isSignedIn,
  previousMessages,
  catalogueContext,
  consultationContext,
}: WizrdRequestOptions): Record<string, Json> {
  const body: Record<string, Json> = {
    message,
    catalogue_context: catalogueContext,
    consultation_context: consultationContext,
  };

  validateContextSizes(catalogueContext, consultationContext);

  if (isSignedIn) {
    if (conversationId) body.conversation_id = conversationId;
  } else {
    body.history = limitGuestHistory(previousMessages);
  }

  validateRequestSize(body);
  return body;
}

export function parseWizrdResponse(value: unknown): {
  reply: string;
  conversationId: string | null;
  persisted: boolean;
} {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("WiZrd returned an unreadable response.");
  }

  const response = value as Record<string, unknown>;
  if (
    typeof response.reply !== "string" ||
    !response.reply.trim() ||
    !("conversation_id" in response) ||
    (response.conversation_id !== null &&
      (typeof response.conversation_id !== "string" ||
        !response.conversation_id.trim())) ||
    typeof response.persisted !== "boolean"
  ) {
    throw new Error("WiZrd returned an incomplete response.");
  }

  return {
    reply: response.reply.trim(),
    conversationId: response.conversation_id,
    persisted: response.persisted,
  };
}

type WizrdFunctionClient = Pick<SupabaseClient<Database>, "functions">;

export async function invokeWizrdFunction(
  client: WizrdFunctionClient,
  body: Record<string, Json>,
  signal: AbortSignal,
): Promise<{
  reply: string;
  conversationId: string | null;
  persisted: boolean;
}> {
  const { data, error } = await client.functions.invoke<unknown>("wizrd", {
    body,
    signal,
  });
  if (error) {
    throw await getFunctionFailure(error);
  }
  return parseWizrdResponse(data);
}

export function parseSavedConversations(value: unknown): SavedConversation[] {
  if (!Array.isArray(value)) {
    throw new Error("Saved conversations returned an unreadable response.");
  }

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        throw new Error("A saved conversation has an invalid format.");
      }

      const row = item as Record<string, unknown>;
      if (typeof row.id !== "string" || !row.id.trim()) {
        throw new Error("A saved conversation is missing its identifier.");
      }
      if (row.title !== undefined && row.title !== null && typeof row.title !== "string") {
        throw new Error("A saved conversation has an invalid title.");
      }
      const updatedAt =
        typeof row.updated_at === "string"
          ? row.updated_at
          : typeof row.created_at === "string"
            ? row.created_at
            : null;

      return {
        id: row.id,
        title: typeof row.title === "string" ? row.title : null,
        updatedAt,
      };
    })
    .sort((left, right) =>
      (right.updatedAt ?? "").localeCompare(left.updatedAt ?? ""),
    );
}

export function parseSavedMessages(value: unknown): AIConversationMessage[] {
  if (!Array.isArray(value)) {
    throw new Error("Saved messages returned an unreadable response.");
  }

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        throw new Error("A saved message has an invalid format.");
      }

      const row = item as Record<string, unknown>;
      let role: AIConversationMessage["role"];
      if (row.role === "user") {
        role = "user";
      } else if (row.role === "assistant") {
        role = "assistant";
      } else {
        throw new Error("A saved message has an invalid format.");
      }
      if (
        typeof row.id !== "string" ||
        typeof row.content !== "string"
      ) {
        throw new Error("A saved message has an invalid format.");
      }

      return {
        message: {
          id: row.id,
          role,
          content: row.content,
        },
        createdAt: typeof row.created_at === "string" ? row.created_at : "",
      };
    })
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .map(({ message }) => message);
}

type ConversationReader = Pick<SupabaseClient<Database>, "from">;

export async function loadSavedConversations(
  client: ConversationReader,
): Promise<SavedConversation[]> {
  const { data, error } = await client
    .from("ai_conversations")
    .select("*")
    .limit(50);
  if (error) throw new Error("Saved conversations could not be loaded.");
  return parseSavedConversations(data);
}

export async function loadSavedMessages(
  client: ConversationReader,
  conversationId: string,
): Promise<AIConversationMessage[]> {
  const { data, error } = await client
    .from("ai_messages")
    .select("*")
    .eq("conversation_id", conversationId);
  if (error) throw new Error("This saved conversation could not be loaded.");
  return parseSavedMessages(data);
}

export type WaitingMessageGroup = keyof typeof waitingMessages;

export function getWaitingMessageGroup(message: string): WaitingMessageGroup {
  const trimmed = message.trim();
  if (trimmed.endsWith("?")) return "question";
  if (/\b(recommend|recommendation|problem|issue|options|should|best)\b/i.test(trimmed)) {
    return "recommendation";
  }
  return "statement";
}

export function chooseWaitingMessage(
  message: string,
  previousMessage: string | null,
  random: () => number = Math.random,
): string {
  const candidates = waitingMessages[getWaitingMessageGroup(message)];
  const nonRepeating = candidates.filter((candidate) => candidate !== previousMessage);
  const options = nonRepeating.length ? nonRepeating : candidates;
  const index = Math.min(options.length - 1, Math.floor(random() * options.length));
  return options[index];
}
