"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatAdminDate } from "@/components/admin/admin-ui";

type TranscriptResponse = {
  title: string;
  updatedAt: string | null;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
  }>;
  page: number;
  pageCount: number;
  total: number;
};

type TranscriptState = {
  requestKey: string;
  data: TranscriptResponse | null;
  error: string | null;
};

function isTranscriptResponse(value: unknown): value is TranscriptResponse {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.title === "string" &&
    (typeof record.updatedAt === "string" || record.updatedAt === null) &&
    Array.isArray(record.messages) &&
    Number.isInteger(record.page) &&
    Number.isInteger(record.pageCount) &&
    Number.isInteger(record.total)
  );
}

export function AIConversationTranscript({
  conversationId,
  page,
}: {
  conversationId: string;
  page: number;
}) {
  const requestKey = `${conversationId}:${page}`;
  const [state, setState] = useState<TranscriptState>({
    requestKey: "",
    data: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    void fetch(
      `/api/admin/ai/conversations/${encodeURIComponent(conversationId)}?page=${page}`,
      { credentials: "same-origin", signal: controller.signal },
    )
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Transcript could not be loaded.";
          throw new Error(message);
        }
        if (!isTranscriptResponse(result)) {
          throw new Error("Transcript response was not in the expected format.");
        }
        setState({ requestKey, data: result, error: null });
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") {
          return;
        }
        setState({
          requestKey,
          data: null,
          error:
            cause instanceof Error
              ? cause.message
              : "Transcript could not be loaded.",
        });
      });

    return () => controller.abort();
  }, [conversationId, page, requestKey]);

  if (state.requestKey === requestKey && state.error) {
    return (
      <div className="admin-panel admin-error" role="alert">
        <h3>Transcript unavailable</h3>
        <p>{state.error}</p>
        <Link className="admin-button admin-button--quiet" href="/admin/ai">
          Back to WiZrd AI
        </Link>
      </div>
    );
  }
  if (state.requestKey !== requestKey || !state.data) {
    return (
      <div className="admin-panel" role="status">
        <p className="admin-inline-empty">Loading protected transcript…</p>
      </div>
    );
  }
  const { data } = state;

  return (
    <section className="admin-panel admin-transcript">
      <div className="admin-panel__heading">
        <div>
          <h3>{data.title}</h3>
          <p>{data.total.toLocaleString()} messages · last updated {formatAdminDate(data.updatedAt)}</p>
        </div>
        <Link className="admin-button admin-button--quiet" href="/admin/ai">
          All conversations
        </Link>
      </div>
      {data.messages.length === 0 ? (
        <p className="admin-inline-empty">No saved messages in this conversation.</p>
      ) : (
        <ol className="admin-transcript__messages">
          {data.messages.map((message) => (
            <li
              className={`admin-transcript__message admin-transcript__message--${message.role}`}
              key={message.id}
            >
              <span>{message.role}</span>
              <p>{message.content}</p>
            </li>
          ))}
        </ol>
      )}
      {data.pageCount > 1 && (
        <nav aria-label="Transcript pagination" className="admin-pagination">
          <Link
            aria-disabled={data.page <= 1}
            className="admin-button admin-button--quiet"
            href={`/admin/ai/${conversationId}?page=${Math.max(1, data.page - 1)}`}
            tabIndex={data.page <= 1 ? -1 : undefined}
          >
            Older messages
          </Link>
          <span>Page {data.page} of {data.pageCount}</span>
          <Link
            aria-disabled={data.page >= data.pageCount}
            className="admin-button admin-button--quiet"
            href={`/admin/ai/${conversationId}?page=${Math.min(data.pageCount, data.page + 1)}`}
            tabIndex={data.page >= data.pageCount ? -1 : undefined}
          >
            Newer messages
          </Link>
        </nav>
      )}
    </section>
  );
}
