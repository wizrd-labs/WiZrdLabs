"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  clearProjectDraft,
  createEmptyProjectDraft,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
} from "@/lib/project-draft";
import { useProjectAutosave } from "@/lib/use-project-autosave";
import {
  getConsultationQuestions,
} from "@/data/consultation-questions";
import { getServiceProfile } from "@/data/service-profiles";
import {
  createConsultationHref,
  formatPrice,
  type SelectableOffer,
  type ServiceOption,
} from "@/data/services";

type BriefScreenProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
  projectId: string;
  initialContext: import("@/lib/supabase/database.types").Json | null;
};

export function BriefScreen({
  service,
  packageOption,
  projectId,
  initialContext,
}: BriefScreenProps) {
  use(browser("Loading your saved brief…"));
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
  const {
    draft,
    setDraft,
    saveState,
    saveError,
    savedAt,
    hasUnsavedChanges,
    retrySave,
    reloadSavedVersion,
  } = useProjectAutosave({
    projectId,
    initialContext,
    fallbackDraft: initialDraft,
  });
  const [accepted, setAccepted] = useState(Boolean(draft.acceptedAt));
  const legacyDraftCleared = useRef(false);

  useEffect(() => {
    if (saveState !== "saved" || !savedAt || legacyDraftCleared.current) {
      return;
    }
    try {
      clearProjectDraft(storageKey, legacyStorageKeys);
      legacyDraftCleared.current = true;
    } catch {
      // The server-confirmed project remains authoritative if local cleanup fails.
    }
  }, [legacyStorageKeys, saveState, savedAt, storageKey]);

  function handleAcceptDraft() {
    if (!accepted) return;
    setDraft((current) => ({
      ...current,
      acceptedAt: current.acceptedAt ?? Date.now(),
    }));
  }

  function handleBriefEdit(sectionId: string, value: string) {
    const nextDraft = {
      ...draft,
      briefEdits: { ...draft.briefEdits, [sectionId]: value },
      acceptedAt: undefined,
    };
    setDraft(nextDraft);
    setAccepted(false);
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
          href={createConsultationHref(service.id, packageOption.id, projectId)}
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
        <BriefSection className="brief-section--wide" title="1. Project overview">
          <EditableBriefField
            id="project-overview"
            label="Project overview"
            value={
              draft.briefEdits["project-overview"] ??
              `${getServiceProfile(service.id as Parameters<typeof getServiceProfile>[0]).overview} Intended selection: ${packageOption.name}.`
            }
            onChange={handleBriefEdit}
          />
        </BriefSection>

        <BriefSection title="2. Business and customer context">
          <EditableBriefField
            id="business-context"
            label="Business and customer context"
            value={
              draft.briefEdits["business-context"] ??
              draft.answers["business-type"] ??
              "Not supplied."
            }
            onChange={handleBriefEdit}
          />
        </BriefSection>

        <BriefSection title="3. Goals and expected outcomes">
          <EditableBriefField
            id="goals"
            label="Goals and expected outcomes"
            value={
              draft.briefEdits.goals ??
              draft.answers["project-objective"] ??
              "Not supplied."
            }
            onChange={handleBriefEdit}
            rows={4}
          />
        </BriefSection>

        <BriefSection title="4. Functional or creative requirements">
          {getConsultationQuestions(
            service.id as Parameters<typeof getConsultationQuestions>[0],
          ).map((question) => {
            const answer = draft.answers[question.id];
            if (!answer) return null;
            return (
              <EditableBriefField
                id={`answer-${question.id}`}
                key={question.id}
                label={question.label}
                value={
                  draft.briefEdits[`answer-${question.id}`] ?? answer
                }
                onChange={handleBriefEdit}
                rows={3}
              />
            );
          })}
          {!Object.keys(draft.answers).length ? (
            <p>No consultation answers have been supplied.</p>
          ) : null}
        </BriefSection>

        <BriefSection title="5. Deliverables and approved scope">
          <ul className="brief-notes">
            {packageOption.scope.map((statement, index) => (
              <li key={`${statement.text}-${index}`}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {statement.tags.includes("excluded")
                  ? `Exclusion: ${statement.text}`
                  : statement.text}
              </li>
            ))}
          </ul>
        </BriefSection>

        <BriefSection title="6. Dependencies and customer materials">
          <EditableBriefField
            id="dependencies"
            label="Customer-provided materials and dependencies"
            value={
              draft.briefEdits.dependencies ??
              draft.answers.materials ??
              "Not supplied."
            }
            onChange={handleBriefEdit}
            rows={4}
          />
        </BriefSection>

        <BriefSection title="7. Timeline expectations">
          <p>
            {packageOption.timeline ??
              "No package timeline is specified in the approved catalogue."}
            {draft.answers.timing
              ? ` Customer target: ${draft.answers.timing}.`
              : " Customer target date: not supplied."}
          </p>
        </BriefSection>

        <BriefSection title="8. Additional notes">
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
            <p>{draft.answers["additional-notes"] ?? "No additional notes supplied."}</p>
          )}
        </BriefSection>

        <BriefSection title="9. Selected package and commercial scope">
          <p>
            Approved package: {packageOption.name} ({formatPrice(packageOption.price)}).
          </p>
          <p>
            Revisions: {packageOption.revisionAllowance ?? "Not specified in the approved catalogue."}
          </p>
          <p>
            Support: {packageOption.supportPeriod ?? "Not specified in the approved catalogue."}
          </p>
          <p>{service.commercialTerms.sourceText}</p>
        </BriefSection>
      </div>

      <div className="brief-actions">
        <label className="brief-acceptance">
          <input
            checked={accepted}
            onChange={(event) => {
              const nextAccepted = event.target.checked;
              setAccepted(nextAccepted);
              if (!nextAccepted && draft.acceptedAt) {
                setDraft((current) => ({
                  ...current,
                  acceptedAt: undefined,
                }));
              }
            }}
            type="checkbox"
          />
          <span>
            I have reviewed this draft and understand it is not a contract.
            WiZrd Labs must confirm final scope, pricing and delivery terms.
          </span>
        </label>
        <div className="brief-actions__bottom">
          <p
            className={saveState === "failed" ? "inline-error" : ""}
            role={saveState === "failed" ? "alert" : "status"}
          >
            {saveState === "saving"
                ? "Saving your brief…"
                : saveState === "failed"
                  ? saveError
                  : savedAt
                    ? `Saved ${new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(savedAt))}. An accepted brief is not a formal project submission.`
                    : hasUnsavedChanges
                      ? "Your local changes are waiting to be saved."
                      : "Your consultation is saved. Final scope, pricing, and delivery terms still require confirmation."}
          </p>
          <button
            className="portal-button portal-button--primary"
            disabled={!accepted || Boolean(draft.acceptedAt)}
            onClick={handleAcceptDraft}
            type="button"
          >
            {draft.acceptedAt ? "Brief review recorded" : "Record brief review"}{" "}
            <span aria-hidden="true">→</span>
          </button>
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

function EditableBriefField({
  id,
  label,
  value,
  onChange,
  disabled = false,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (sectionId: string, value: string) => void;
  disabled?: boolean;
  rows?: number;
}) {
  return (
    <label className="brief-edit-field">
      <span>{label}</span>
      <textarea
        id={id}
        disabled={disabled}
        onChange={(event) => onChange(id, event.target.value)}
        rows={rows}
        value={value}
      />
    </label>
  );
}

function BriefSection({ children, className = "", title }: BriefSectionProps) {
  return (
    <section className={`brief-section ${className}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
