"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createBriefHref,
  createConfirmationHref,
} from "@/data/services";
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
>;

type SubmissionStateProps = {
  cleanupWarning: boolean;
  draftKey: string;
  legacyDraftKeys: string[];
  project: SubmissionProject;
};

export function SubmissionState({
  cleanupWarning,
  draftKey,
  legacyDraftKeys,
  project,
}: SubmissionStateProps) {
  const router = useRouter();
  const [cleanupStatus, setCleanupStatus] = useState<
    ProjectDraftCleanupStatus | "checking"
  >("checking");
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [isCleaning, setIsCleaning] = useState(false);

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
      <h1 id="submission-title">Your consultation project is ready.</h1>
      <p className="submission-screen__message">
        Your project is saved with status <strong>{project.status}</strong>.
        This creates a persistent consultation record; it does not mean the
        project has been submitted, approved, or activated.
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
            href={createBriefHref(project.service_key, project.offer_key)}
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
          href={createBriefHref(project.service_key, project.offer_key)}
        >
          Start another project
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  );
}
