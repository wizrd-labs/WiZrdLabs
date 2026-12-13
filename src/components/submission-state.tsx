"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useState } from "react";
import { RouteNotice } from "@/components/route-notice";
import {
  createEmptyProjectDraft,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
} from "@/lib/project-draft";
import {
  createBriefHref,
  formatPrice,
  type SelectableOffer,
  type ServiceOption,
} from "@/data/services";

type SubmissionStateProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
};

export function SubmissionState({
  service,
  packageOption,
}: SubmissionStateProps) {
  use(browser("Submission status is read from this browser session."));
  const storageKey = getProjectDraftKey(service.id, packageOption.id);
  const legacyStorageKeys = getLegacyProjectDraftKeys(
    service.legacyIds,
    "legacyIds" in packageOption ? packageOption.legacyIds : undefined,
  );
  const [draftState] = useState(() => {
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
  const { draft, error: storageError } = draftState;

  if (storageError) {
    return (
      <RouteNotice
        description={storageError}
        eyebrow="06 / LOCAL REVIEW"
        title="Your draft is unavailable."
      />
    );
  }

  if (!draft?.acceptedAt) {
    return (
      <RouteNotice
        actionHref={createBriefHref(service.id, packageOption.id)}
        actionLabel="Review your draft"
        description="No locally accepted draft was found for this selection."
        eyebrow="06 / LOCAL REVIEW"
        title="Review your project first."
      />
    );
  }

  return (
    <section className="submission-screen" aria-labelledby="submission-title">
      <p className="screen-eyebrow">06 / Submission status</p>
      <div className="submission-status-mark" aria-hidden="true">
        <span>!</span>
      </div>
      <h1 id="submission-title">Your draft is accepted, not submitted.</h1>
      <p className="submission-screen__message">
        Your review is stored in this browser session only. Project intake is
        not connected, so WiZrd Labs has not received your request or notes.
      </p>
      <div className="submission-summary">
        <span>{service.name}</span>
        <strong>
          {packageOption.name} <i>{formatPrice(packageOption.price)}</i>
        </strong>
      </div>
      <p className="submission-screen__note">
        No project request has been sent. Final scope, pricing and delivery
        terms still require confirmation from WiZrd Labs.
      </p>
      <div className="submission-actions">
        <Link
          className="portal-button portal-button--primary"
          href={createBriefHref(service.id, packageOption.id)}
        >
          Review accepted draft <span aria-hidden="true">→</span>
        </Link>
        <Link className="portal-button portal-button--quiet" href="/">
          Return to services
        </Link>
      </div>
    </section>
  );
}
