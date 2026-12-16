"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createBriefHref,
  createConfirmationHref,
  createConsultationHref,
} from "@/data/services";
import { readStoredProjectContext } from "@/lib/project-context";
import {
  clearProjectDraftWithCleanupReceipt,
  getProjectDraftCleanupStatus,
  type ProjectDraftCleanupStatus,
} from "@/lib/project-draft";
import type { Tables } from "@/lib/supabase/database.types";

type SubmissionProject = Pick<
  Tables<"projects">,
  | "id"
  | "offer_key"
  | "offer_name_snapshot"
  | "offer_type"
  | "service_key"
  | "service_name_snapshot"
  | "status"
  | "business_context"
  | "updated_at"
>;

type SubmissionStateProps = {
  cleanupWarning: boolean;
  context: Tables<"projects">["business_context"];
  draftKey: string;
  legacyDraftKeys: string[];
  project: SubmissionProject;
  updatedAt: string;
};

export function SubmissionState({
  cleanupWarning,
  context,
  draftKey,
  legacyDraftKeys,
  project,
  updatedAt,
}: SubmissionStateProps) {
  const router = useRouter();
  const [cleanupStatus, setCleanupStatus] = useState<
    ProjectDraftCleanupStatus | "checking"
  >("checking");
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [isCleaning, setIsCleaning] = useState(false);
  const savedContext = readStoredProjectContext(context);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        setCleanupStatus(
          getProjectDraftCleanupStatus(
            draftKey,
            project.id,
            legacyDraftKeys,
            cleanupWarning,
          ),
        );
      } catch {
        setCleanupStatus("blocked");
      }
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [cleanupWarning, draftKey, legacyDraftKeys, project.id]);

  function retryCleanup() {
    setIsCleaning(true);
    setCleanupError(null);
    try {
      const wasCleared = clearProjectDraftWithCleanupReceipt(
        draftKey,
        project.id,
        legacyDraftKeys,
      );
      if (!wasCleared) {
        setCleanupStatus("blocked");
        setCleanupError(
          "The project cleanup receipt no longer matches this project and retry key. No draft key was removed.",
        );
        return;
      }
      setCleanupStatus("ready");
      router.replace(createConfirmationHref(project.id));
    } catch {
      setCleanupError(
        "Browser storage is still unavailable. The project and retry receipt are preserved; retry cleanup before starting another project.",
      );
    } finally {
      setIsCleaning(false);
    }
  }

  return (
    <section className="submission-screen" aria-labelledby="submission-title">
      <p className="screen-eyebrow">06 / Project status</p>
      <div className="submission-status-mark" aria-hidden="true">
        <span>✓</span>
      </div>
      <h1 id="submission-title">
        {project.status === "consultation"
          ? "Your consultation is saved."
          : "Your project details are ready."}
      </h1>
      <p className="submission-screen__message">
        Status: <strong>{project.status}</strong>. A saved consultation is not
        a formal submission, approval, or active project.
      </p>
      <div className="submission-summary">
        <span>{project.service_name_snapshot}</span>
        <strong>
          {project.offer_name_snapshot} <i>{project.offer_type}</i>
        </strong>
      </div>
      <p className="submission-screen__note">
        Project reference: {project.id}. WiZrd Labs must confirm final scope,
        pricing, and delivery terms.
      </p>
      <p className="submission-screen__note">
        Last server-confirmed update:{" "}
        {new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(updatedAt))}
        {savedContext.ok && savedContext.savedAt
          ? ` (brief saved ${new Intl.DateTimeFormat(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(savedContext.savedAt))})`
          : ""}
      </p>
      {savedContext.ok ? (
        <section className="saved-consultation" aria-label="Saved consultation">
          {Object.keys(savedContext.value.briefEdits).length ? (
            <div>
              <h2>Brief edits</h2>
              {Object.entries(savedContext.value.briefEdits).map(
                ([section, text]) => (
                  <p key={section}>
                    <strong>{section.replace(/-/g, " ")}:</strong> {text}
                  </p>
                ),
              )}
            </div>
          ) : null}
          {Object.keys(savedContext.value.answers).length ? (
            <div>
              <h2>Questionnaire answers</h2>
              {Object.entries(savedContext.value.answers).map(
                ([question, answer]) => (
                  <p key={question}>
                    <strong>{question.replace(/-/g, " ")}:</strong> {answer}
                  </p>
                ),
              )}
            </div>
          ) : null}
          {savedContext.value.notes.length ? (
            <div>
              <h2>Your consultation notes</h2>
              {savedContext.value.notes.map((note, index) => (
                <p key={`${index}-${note}`}>{note}</p>
              ))}
            </div>
          ) : null}
          {savedContext.value.acceptedAt !== null ? (
            <p className="submission-screen__note">
              You marked this brief reviewed. This does not submit the project.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="submission-screen__note" role="alert">
          Saved consultation details could not be read safely.
        </p>
      )}
      {project.status === "consultation" ? (
        <div className="submission-project-actions">
          <Link
            className="portal-button portal-button--primary"
            href={createConsultationHref(
              project.service_key,
              project.offer_key,
              project.id,
            )}
          >
            Continue consultation
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            className="portal-button portal-button--quiet"
            href={createBriefHref(
              project.service_key,
              project.offer_key,
              project.id,
            )}
          >
            Review brief
          </Link>
        </div>
      ) : null}
      {cleanupStatus === "checking" ? (
        <p className="submission-screen__note" role="status">
          Checking this project’s local retry state…
        </p>
      ) : cleanupStatus === "retry" ? (
        <div className="submission-screen__note" role="alert">
          <p>
            This project is confirmed, but the browser could not clear its
            matching pending retry key. Clear it before starting another
            project to avoid replaying this one.
          </p>
          {cleanupError ? <p>{cleanupError}</p> : null}
          <button
            className="portal-button portal-button--quiet"
            disabled={isCleaning}
            onClick={retryCleanup}
            type="button"
          >
            {isCleaning ? "Retrying cleanup…" : "Retry local cleanup"}
          </button>
        </div>
      ) : cleanupStatus === "retry-creation" ? (
        <div className="submission-screen__note" role="alert">
          <p>
            This project may already have been created, but its cleanup receipt
            was not saved. Return to the same brief and retry with its saved
            request key; the existing project can then be confirmed safely.
          </p>
          <Link
            className="portal-button portal-button--quiet"
            href={createBriefHref(
              project.service_key,
              project.offer_key,
              project.id,
            )}
          >
            Return to brief and retry this project
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : cleanupStatus === "blocked" ? (
        <p className="submission-screen__note" role="alert">
          The local retry state could not be matched safely to this project.
          No retry key was removed, and another project cannot be started from
          here. Your confirmed project remains saved.
          {cleanupError ? ` ${cleanupError}` : ""}
        </p>
      ) : (
        <Link
          className="portal-button portal-button--quiet"
          href={
            project.status === "consultation"
              ? createConsultationHref(
                  project.service_key,
                  project.offer_key,
                  project.id,
                )
              : "/account"
          }
        >
          {project.status === "consultation"
            ? "Continue saved consultation"
            : "Return to account"}
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  );
}
