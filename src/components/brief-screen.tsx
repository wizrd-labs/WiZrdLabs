"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { browser } from "react-dom";
import { useState, type ReactNode } from "react";
import {
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
  writeProjectDraft,
  type ProjectDraft,
} from "@/lib/project-draft";
import {
  createConfirmationHref,
  createConsultationHref,
  formatPrice,
  type SelectableOffer,
  type ServiceOption,
} from "@/data/services";

type BriefScreenProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
};

export function BriefScreen({ service, packageOption }: BriefScreenProps) {
  use(browser("The project brief is based on notes in this browser session."));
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
        draft: { messages: [] },
        error:
          error instanceof Error
            ? error.message
            : "The local project draft could not be read.",
      };
    }
  });
  const router = useRouter();
  const [draft, setDraft] = useState<ProjectDraft>(initialDraft.draft);
  const [accepted, setAccepted] = useState(Boolean(initialDraft.draft.acceptedAt));
  const [storageError, setStorageError] = useState<string | null>(
    initialDraft.error,
  );

  function handleAcceptDraft() {
    if (!accepted) {
      return;
    }

    const acceptedDraft = { ...draft, acceptedAt: Date.now() };
    try {
      writeProjectDraft(storageKey, acceptedDraft);
      setDraft(acceptedDraft);
      setStorageError(null);
      router.push(createConfirmationHref(service.id, packageOption.id));
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Your review could not be saved in this browser session.",
      );
    }
  }

  return (
    <section className="brief-screen" aria-labelledby="brief-title">
      <div className="brief-heading">
        <div>
          <p className="screen-eyebrow">05 / Project brief review</p>
          <h1 id="brief-title">Review your project draft.</h1>
        </div>
        <Link
          className="portal-button portal-button--quiet"
          href={createConsultationHref(service.id, packageOption.id)}
        >
          Request changes
        </Link>
      </div>

      <div className="brief-summary">
        <span>
          <small>SERVICE</small>
          <strong>{service.name}</strong>
        </span>
        <span>
          <small>PACKAGE</small>
          <strong>
            {packageOption.name} <i>{formatPrice(packageOption.price)}</i>
          </strong>
        </span>
      </div>

      <div className="brief-content">
        <BriefSection
          className="brief-section--wide"
          title="Project overview"
        >
          <p>
            This is a draft preview, not an AI-generated summary. Review the
            notes you saved below and clarify anything that is missing.
          </p>
        </BriefSection>

        <BriefSection title="Requirements">
          {draft.messages.length ? (
            <ul className="brief-notes">
              {draft.messages.map((message, index) => (
                <li key={message.id}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {message.text}
                </li>
              ))}
            </ul>
          ) : (
            <p>No project notes have been added to this draft.</p>
          )}
        </BriefSection>

        <BriefSection title="Functional specifications">
          <p>
            Not defined in this preview. Functionality will need to be reviewed
            and agreed with WiZrd Labs.
          </p>
        </BriefSection>

        <BriefSection title="Design direction">
          <p>
            Not defined in this preview. No design decisions have been assumed.
          </p>
        </BriefSection>

        <BriefSection title="Integrations">
          <p>
            No integrations have been confirmed. Any required systems or
            connections must be reviewed with WiZrd Labs.
          </p>
        </BriefSection>

        <BriefSection title="Deliverables">
          <p>
            The approved catalogue defines the selected offer&apos;s listed
            scope. Project-specific requirements, exclusions and any custom
            quotation still need confirmation by WiZrd Labs.
          </p>
        </BriefSection>

        <BriefSection title="Outstanding questions">
          <p>
            WiZrd AI is not connected, so this preview has not generated
            follow-up questions. Requirements still need human review.
          </p>
        </BriefSection>

        <BriefSection title="Price assumptions">
          <p>
            Selected offer: {packageOption.name} ({formatPrice(packageOption.price)}).
            Additional costs, final scope and delivery terms have not been
            assessed and must be confirmed by WiZrd Labs.
          </p>
        </BriefSection>
      </div>

      <div className="brief-actions">
        <label className="brief-acceptance">
          <input
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            type="checkbox"
          />
          <span>
            I have reviewed this draft and understand it is not a contract.
            WiZrd Labs must confirm final scope, pricing and delivery terms.
          </span>
        </label>
        <div className="brief-actions__bottom">
          <p className={storageError ? "inline-error" : ""} role="status">
            {storageError ??
              "Accepting records your review in this browser only. It does not submit a request."}
          </p>
          <button
            className="portal-button portal-button--primary"
            disabled={!accepted || Boolean(storageError)}
            onClick={handleAcceptDraft}
            type="button"
          >
            Accept draft <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}

type BriefSectionProps = {
  children: ReactNode;
  className?: string;
  title: string;
};

function BriefSection({ children, className = "", title }: BriefSectionProps) {
  return (
    <section className={`brief-section ${className}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
