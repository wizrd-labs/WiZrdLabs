"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { browser } from "react-dom";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/client";
import {
  createConsultationBusinessContext,
  parseConsultationBusinessContextV1,
  validateGuestContact,
  type ConsultationBusinessContextV1,
  type GuestContactDetails,
} from "@/lib/guest-approval";
import {
  createEmptyProjectDraft,
  clearProjectDraftWithCleanupReceipt,
  getConsultationCreationKey,
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
  readProjectDraft,
  writeProjectCleanupReceipt,
  writeProjectDraft,
  type ProjectDraft,
} from "@/lib/project-draft";
import {
  getConsultationQuestions,
} from "@/data/consultation-questions";
import { getServiceProfile } from "@/data/service-profiles";
import {
  createBriefHref,
  createConfirmationHref,
  createConsultationHref,
  formatPrice,
  type SelectableOffer,
  type ServiceOption,
} from "@/data/services";
import type { Json } from "@/lib/supabase/database.types";

const maxBusinessContextBytes = 16 * 1024;
const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function createBusinessContext(draft: ProjectDraft): Json {
  return createConsultationBusinessContext(
    draft.answers,
    draft.messages.map((message) => message.text),
    draft.briefEdits,
    draft.acceptedAt ? new Date(draft.acceptedAt).toISOString() : null,
  );
}

function hasMeaningfulConsultationContent(draft: ProjectDraft): boolean {
  return (
    Object.values(draft.answers).some((value) => value.trim().length > 0) ||
    draft.messages.some((message) => message.text.trim().length > 0) ||
    Object.values(draft.briefEdits).some((value) => value.trim().length > 0)
  );
}

function getRpcErrorCode(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return null;
}

function getDraftRpcErrorMessage(error: unknown): string {
  switch (getRpcErrorCode(error)) {
    case "P0001":
    case "40001":
      return "This consultation changed in another session. Reload it and review the latest saved version before approving.";
    case "P0002":
      return "This consultation could not be found or is no longer active. Reopen it from your account and try again.";
    case "42501":
      return "Your sign-in session could not be verified. Sign in again to approve this consultation.";
    case "22023":
      return "Add meaningful details to the consultation brief before approving it.";
    default:
      return "We could not confirm approval. Your consultation is preserved; please retry.";
  }
}

function stableStringifyJson(value: Json): string {
  if (value === null) {
    return "null";
  }
  if (typeof value !== "object") {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new Error("The project context could not be serialized.");
    }
    return serialized;
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringifyJson).join(", ")}]`;
  }

  const entries = Object.keys(value)
    .sort()
    .map((key) => {
      const nestedValue = value[key];
      if (nestedValue === undefined) {
        throw new Error("The project context could not be serialized.");
      }
      return `${JSON.stringify(key)}: ${stableStringifyJson(nestedValue)}`;
    });
  return `{${entries.join(", ")}}`;
}

async function readResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getResponseError(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return null;
}

type BriefScreenProps = {
  service: ServiceOption;
  packageOption: SelectableOffer;
};

type SavedConsultationRecovery = {
  context: ConsultationBusinessContextV1;
  revision: number;
  state: string;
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
        draft: createEmptyProjectDraft(service.id, packageOption.id),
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
  const [submissionMessage, setSubmissionMessage] = useState<string | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsReload, setNeedsReload] = useState(false);
  const [authRecoveryRequired, setAuthRecoveryRequired] = useState(false);
  const [savedRecovery, setSavedRecovery] =
    useState<SavedConsultationRecovery | null>(null);
  const [guestApprovalOpen, setGuestApprovalOpen] = useState(false);
  const [guestContactError, setGuestContactError] = useState<string | null>(
    null,
  );
  const [guestContactNotice, setGuestContactNotice] = useState<string | null>(
    null,
  );
  const [guestContact, setGuestContact] = useState<GuestContactDetails>({
    fullName: "",
    email: "",
    phone: "",
    preferredContactMethod: "email",
    permissionToContact: false,
  });
  const submissionInProgress = useRef(false);

  async function handleAcceptDraft() {
    if (!accepted || submissionInProgress.current) {
      return;
    }

    submissionInProgress.current = true;
    setIsSubmitting(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        setSubmissionMessage(
          "The approval service is unavailable. Please try again later.",
        );
        return;
      }

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) {
        setSubmissionMessage(
          "Your sign-in could not be verified. Please refresh and try again.",
        );
        setAuthRecoveryRequired(true);
        return;
      }
      if (!user) {
        setGuestApprovalOpen(true);
        setSubmissionMessage(null);
        return;
      }

      const approvalRequestKey =
        draft.idempotencyKey ?? getConsultationCreationKey(storageKey);
      let acceptedDraft: ProjectDraft = {
        ...draft,
        acceptedAt: draft.acceptedAt ?? Date.now(),
        idempotencyKey: approvalRequestKey,
      };
      const businessContext = createBusinessContext(acceptedDraft);

      if (!hasMeaningfulConsultationContent(acceptedDraft)) {
        setSubmissionMessage(
          "Add meaningful business details, project notes, or brief edits before approving.",
        );
        return;
      }

      try {
        writeProjectDraft(storageKey, acceptedDraft);
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? error.message
            : "Your review could not be saved in this browser session.",
        );
        return;
      }
      setDraft(acceptedDraft);
      setStorageError(null);
      setSubmissionMessage(null);
      setNeedsReload(false);
      setAuthRecoveryRequired(false);

      if (
        new TextEncoder().encode(stableStringifyJson(businessContext))
          .byteLength > maxBusinessContextBytes
      ) {
        setSubmissionMessage(
          "Your consultation brief is too large to save. Reduce the amount of information and try again.",
        );
        return;
      }

      let consultationDraftId = acceptedDraft.consultationDraftId;
      let expectedRevision = acceptedDraft.consultationRevision;
      const hasKnownRevision = expectedRevision !== undefined;
      if (!consultationDraftId) {
        const response = await fetch("/api/consultation-drafts", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serviceId: service.id,
            offerId: packageOption.id,
            offerType: packageOption.kind,
          }),
        });
        const responseBody = await readResponseJson(response);
        if (response.status === 401) {
          router.push(
            createAuthHref(
              "/login",
              createBriefHref(service.id, packageOption.id),
            ),
          );
          return;
        }
        if (!response.ok) {
          setSubmissionMessage(
            getResponseError(responseBody) ??
              "The consultation draft could not be opened. Please retry.",
          );
          return;
        }
        if (
          typeof responseBody !== "object" ||
          responseBody === null ||
          !("draft" in responseBody) ||
          typeof responseBody.draft !== "object" ||
          responseBody.draft === null ||
          !("id" in responseBody.draft) ||
          typeof responseBody.draft.id !== "string" ||
          !projectIdPattern.test(responseBody.draft.id) ||
          !("revision" in responseBody.draft) ||
          typeof responseBody.draft.revision !== "number" ||
          !Number.isSafeInteger(responseBody.draft.revision) ||
          responseBody.draft.revision < 0
        ) {
          setSubmissionMessage(
            "The consultation draft response could not be verified. Please retry.",
          );
          return;
        }
        consultationDraftId = responseBody.draft.id;
        expectedRevision = responseBody.draft.revision;
        acceptedDraft = {
          ...acceptedDraft,
          consultationDraftId,
        };
        try {
          writeProjectDraft(storageKey, acceptedDraft);
          setDraft(acceptedDraft);
        } catch (error) {
          setStorageError(
            error instanceof Error
              ? error.message
              : "The consultation draft ID could not be saved in this browser session.",
          );
          return;
        }
      }

      const { data: remoteDraft, error: readError } = await supabase
        .from("consultation_drafts")
        .select(
          "id, revision, state, business_context, approved_revision",
        )
        .eq("id", consultationDraftId)
        .maybeSingle();
      if (readError || !remoteDraft) {
        setSubmissionMessage(
          "The saved consultation could not be verified with your account. Please retry.",
        );
        return;
      }

      if (!Number.isSafeInteger(remoteDraft.revision) || remoteDraft.revision < 0) {
        setSubmissionMessage(
          "The saved consultation revision is invalid. Reload the page before retrying.",
        );
        setNeedsReload(true);
        return;
      }

      const sameContext =
        remoteDraft.business_context !== null &&
        stableStringifyJson(remoteDraft.business_context) ===
          stableStringifyJson(businessContext);
      let approvedRevision: number;

      if (remoteDraft.state === "converted") {
        if (
          !sameContext ||
          remoteDraft.approved_revision === null ||
          !Number.isSafeInteger(remoteDraft.approved_revision)
        ) {
          setSubmissionMessage(
            "This consultation has already been submitted with a different brief. Contact WiZrd Labs if you need to change it.",
          );
          return;
        }
        approvedRevision = remoteDraft.approved_revision;
      } else if (remoteDraft.state === "active") {
        if (
          hasKnownRevision &&
          expectedRevision !== undefined &&
          remoteDraft.revision !== expectedRevision &&
          !sameContext
        ) {
          setSubmissionMessage(
            "This consultation changed in another session. Reload it and review the latest saved version before approving.",
          );
          setNeedsReload(true);
          return;
        }
        if (
          !hasKnownRevision &&
          remoteDraft.revision > 0 &&
          !sameContext
        ) {
          setSubmissionMessage(
            "A saved consultation already exists with different details. Reload it and review the latest saved version before approving.",
          );
          setNeedsReload(true);
          return;
        }

        approvedRevision = remoteDraft.revision;
        if (!sameContext) {
          const { data: saveResult, error: saveError } = await supabase.rpc(
            "save_consultation_draft",
            {
              p_draft_id: consultationDraftId,
              p_expected_revision: remoteDraft.revision,
              p_business_context_schema_version: 1,
              p_business_context: businessContext,
            },
          );
          if (saveError) {
            setSubmissionMessage(getDraftRpcErrorMessage(saveError));
            setAuthRecoveryRequired(getRpcErrorCode(saveError) === "42501");
            setNeedsReload(
              ["P0001", "40001"].includes(getRpcErrorCode(saveError) ?? ""),
            );
            return;
          }
          const savedDraft = saveResult?.[0];
          if (
            !savedDraft ||
            savedDraft.draft_id !== consultationDraftId ||
            !Number.isSafeInteger(savedDraft.revision) ||
            savedDraft.revision <= remoteDraft.revision ||
            savedDraft.business_context_schema_version !== 1 ||
            typeof savedDraft.saved_at !== "string"
          ) {
            setSubmissionMessage(
              "The saved brief could not be confirmed. Please retry before approving.",
            );
            return;
          }
          approvedRevision = savedDraft.revision;
        }
      } else {
        setSubmissionMessage(
          "This consultation is no longer active. Reopen it from your account before approving.",
        );
        return;
      }

      const readyDraft = {
        ...acceptedDraft,
        consultationDraftId,
        consultationRevision: approvedRevision,
      };
      try {
        writeProjectDraft(storageKey, readyDraft);
        setDraft(readyDraft);
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? error.message
            : "The approved revision could not be saved in this browser session.",
        );
        return;
      }

      const { data: submissionResult, error: submissionError } =
        await supabase.rpc("submit_consultation_draft", {
          p_draft_id: consultationDraftId,
          p_expected_revision: approvedRevision,
          p_approved: true,
        });
      if (submissionError) {
        setSubmissionMessage(getDraftRpcErrorMessage(submissionError));
        setAuthRecoveryRequired(
          getRpcErrorCode(submissionError) === "42501",
        );
        setNeedsReload(
          ["P0001", "40001"].includes(
            getRpcErrorCode(submissionError) ?? "",
          ),
        );
        return;
      }
      const submittedProject = submissionResult?.[0];
      if (
        !submittedProject ||
        !projectIdPattern.test(submittedProject.project_id) ||
        submittedProject.source_draft_id !== consultationDraftId ||
        submittedProject.status !== "submitted" ||
        typeof submittedProject.submitted_at !== "string" ||
        !Number.isSafeInteger(submittedProject.approved_revision) ||
        submittedProject.approved_revision !== approvedRevision
      ) {
        setSubmissionMessage(
          "The project submission could not be confirmed. Your consultation is preserved; please retry.",
        );
        return;
      }

      const projectId = submittedProject.project_id.toLowerCase();
      const confirmedDraft = { ...readyDraft, idempotencyKey: undefined };
      let cleanupWarning = false;
      try {
        writeProjectCleanupReceipt(
          storageKey,
          projectId,
          approvalRequestKey,
        );
        if (
          !clearProjectDraftWithCleanupReceipt(
            storageKey,
            projectId,
            legacyStorageKeys,
          )
        ) {
          throw new Error("The project cleanup receipt could not be verified.");
        }
        setDraft(confirmedDraft);
        setStorageError(null);
      } catch {
        cleanupWarning = true;
      }
      router.push(createConfirmationHref(projectId, cleanupWarning));
    } catch {
      setSubmissionMessage(
        "Approval could not be confirmed. Your consultation is preserved; please retry.",
      );
    } finally {
      submissionInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  function handleGuestApproval(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateGuestContact(guestContact);
    if (validationError) {
      setGuestContactError(validationError);
      setGuestContactNotice(null);
      return;
    }

    setGuestContactError(null);
    setGuestContactNotice(
      "Guest approval is not available yet. Your details have not been sent.",
    );
  }

  async function handleLoadSavedRecovery() {
    const consultationDraftId = draft.consultationDraftId;
    const supabase = createClient();
    if (!consultationDraftId || !supabase) {
      setSubmissionMessage(
        "The saved consultation could not be opened for recovery.",
      );
      return;
    }

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        setAuthRecoveryRequired(true);
        setSubmissionMessage(
          "Sign in again to recover the latest saved consultation.",
        );
        return;
      }

      const { data: remoteDraft, error } = await supabase
        .from("consultation_drafts")
        .select("revision, state, business_context")
        .eq("id", consultationDraftId)
        .maybeSingle();
      if (
        error ||
        !remoteDraft ||
        !Number.isSafeInteger(remoteDraft.revision) ||
        remoteDraft.revision < 0
      ) {
        setSubmissionMessage(
          "The latest saved consultation could not be loaded. Please retry.",
        );
        return;
      }
      const context = parseConsultationBusinessContextV1(
        remoteDraft.business_context,
      );
      if (!context) {
        setSubmissionMessage(
          "The saved consultation has an invalid format and cannot be recovered safely.",
        );
        return;
      }

      setSavedRecovery({
        context,
        revision: remoteDraft.revision,
        state: remoteDraft.state,
      });
      setSubmissionMessage(null);
    } catch {
      setSubmissionMessage(
        "The latest saved consultation could not be loaded. Please retry.",
      );
    }
  }

  function handleUseSavedVersion() {
    if (!savedRecovery) return;
    const now = Date.now();
    const acceptedAt = savedRecovery.context.acceptedAt
      ? Date.parse(savedRecovery.context.acceptedAt)
      : Number.NaN;
    const recoveredDraft: ProjectDraft = {
      ...draft,
      answers: savedRecovery.context.answers,
      messages: savedRecovery.context.notes.map((text, index) => ({
        id: `${now}-${index}`,
        text,
        createdAt: now,
      })),
      briefEdits: savedRecovery.context.briefEdits,
      acceptedAt:
        savedRecovery.state === "converted" && Number.isFinite(acceptedAt)
          ? acceptedAt
          : undefined,
      consultationRevision: savedRecovery.revision,
    };
    try {
      writeProjectDraft(storageKey, recoveredDraft);
      setDraft(recoveredDraft);
      setAccepted(false);
      setNeedsReload(false);
      setSavedRecovery(null);
      setSubmissionMessage(
        savedRecovery.state === "converted"
          ? "The submitted version is loaded. Approving again will return its existing project."
          : "The latest saved brief is loaded. Review it before approving.",
      );
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "The saved consultation could not be restored in this browser.",
      );
    }
  }

  function handleKeepBrowserVersion() {
    if (!savedRecovery || savedRecovery.state !== "active") return;
    const keptDraft = {
      ...draft,
      acceptedAt: undefined,
      consultationRevision: savedRecovery.revision,
    };
    try {
      writeProjectDraft(storageKey, keptDraft);
      setDraft(keptDraft);
      setAccepted(false);
      setNeedsReload(false);
      setSavedRecovery(null);
      setSubmissionMessage(
        "Your browser version is kept. Approving will replace the active saved brief with these details.",
      );
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Your browser version could not be kept safely.",
      );
    }
  }

  function handleBriefEdit(sectionId: string, value: string) {
    const nextDraft = {
      ...draft,
      briefEdits: { ...draft.briefEdits, [sectionId]: value },
      acceptedAt: undefined,
    };
    setDraft(nextDraft);
    setAccepted(false);
    setSubmissionMessage(null);
    try {
      writeProjectDraft(storageKey, nextDraft);
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "The edited brief could not be saved locally.",
      );
    }
  }

  return (
    <section className="brief-screen" aria-labelledby="brief-title">
      <div className="brief-heading">
        <div>
          <p className="screen-eyebrow">05 / Consultation brief review</p>
          <h1 id="brief-title">Review your consultation draft.</h1>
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
        <BriefSection className="brief-section--wide" title="1. Project overview">
          <EditableBriefField
            id="project-overview"
            label="Project overview"
            value={
              draft.briefEdits["project-overview"] ??
              `${getServiceProfile(service.id as Parameters<typeof getServiceProfile>[0]).overview} Intended selection: ${packageOption.name}.`
            }
            disabled={isSubmitting}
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
            disabled={isSubmitting}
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
            disabled={isSubmitting}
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
                disabled={isSubmitting}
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
            disabled={isSubmitting}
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
            onChange={(event) => setAccepted(event.target.checked)}
            disabled={isSubmitting}
            type="checkbox"
          />
          <span>
            I have reviewed this consultation brief and approve submitting it
            for WiZrd Labs to confirm final scope, pricing, and delivery terms.
          </span>
        </label>
        <div className="brief-actions__bottom">
          <p
            className={storageError || submissionMessage ? "inline-error" : ""}
            role={submissionMessage || storageError ? "alert" : "status"}
          >
            {storageError ??
              submissionMessage ??
              "Approval submits this brief for review. A formal project is created only after the database confirms submission."}
          </p>
          <button
            className="portal-button portal-button--primary"
            disabled={!accepted || Boolean(storageError) || isSubmitting}
            onClick={handleAcceptDraft}
            type="button"
          >
            {isSubmitting ? "Submitting brief…" : "Approve brief"}{" "}
            <span aria-hidden="true">→</span>
          </button>
          {needsReload ? (
            <button
              className="text-button"
              onClick={() => void handleLoadSavedRecovery()}
              type="button"
            >
              Compare saved consultation versions
            </button>
          ) : null}
          {authRecoveryRequired ? (
            <Link
              className="text-button"
              href={createAuthHref(
                "/login",
                createBriefHref(service.id, packageOption.id),
              )}
            >
              Sign in again
            </Link>
          ) : null}
        </div>
      </div>

      {savedRecovery ? (
        <section
          aria-labelledby="saved-recovery-title"
          className="brief-section guest-approval-panel"
        >
          <h2 id="saved-recovery-title">Choose which consultation version to use</h2>
          <p>
            Latest saved revision {savedRecovery.revision}
            {savedRecovery.state === "converted"
              ? " has already been submitted."
              : " is active."}{" "}
            Review the saved content before continuing.
          </p>
          <details>
            <summary>View latest saved brief</summary>
            <pre>{JSON.stringify(savedRecovery.context, null, 2)}</pre>
          </details>
          <div className="guest-approval-panel__actions">
            <button
              className="portal-button portal-button--primary"
              onClick={handleUseSavedVersion}
              type="button"
            >
              Use saved version
            </button>
            {savedRecovery.state === "active" ? (
              <button
                className="portal-button portal-button--quiet"
                onClick={handleKeepBrowserVersion}
                type="button"
              >
                Keep my browser version
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {guestApprovalOpen ? (
        <section
          aria-labelledby="guest-approval-title"
          className="brief-section guest-approval-panel"
        >
          <h2 id="guest-approval-title">Approve as a guest</h2>
          <p>
            Sign in or create an account to submit this consultation now. The
            guest-submission service is not available yet, so this form will
            not send or save your contact details.
          </p>
          <div className="guest-approval-panel__auth">
            <Link
              className="portal-button portal-button--primary"
              href={createAuthHref(
                "/login",
                createBriefHref(service.id, packageOption.id),
              )}
            >
              Sign in to approve
            </Link>
            <Link
              className="portal-button portal-button--quiet"
              href={createAuthHref(
                "/signup",
                createBriefHref(service.id, packageOption.id),
              )}
            >
              Create an account
            </Link>
          </div>
          <form noValidate onSubmit={handleGuestApproval}>
            <label className="brief-edit-field">
              <span>Full name</span>
              <input
                autoComplete="name"
                maxLength={200}
                onChange={(event) =>
                  setGuestContact({
                    ...guestContact,
                    fullName: event.target.value,
                  })
                }
                value={guestContact.fullName}
              />
            </label>
            <label className="brief-edit-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                onChange={(event) =>
                  setGuestContact({
                    ...guestContact,
                    email: event.target.value,
                  })
                }
                type="email"
                value={guestContact.email}
              />
            </label>
            <label className="brief-edit-field">
              <span>Phone number</span>
              <input
                autoComplete="tel"
                onChange={(event) =>
                  setGuestContact({
                    ...guestContact,
                    phone: event.target.value,
                  })
                }
                type="tel"
                value={guestContact.phone}
              />
            </label>
            <label className="brief-edit-field">
              <span>Preferred contact method</span>
              <select
                onChange={(event) =>
                  setGuestContact({
                    ...guestContact,
                    preferredContactMethod:
                      event.target.value === "phone" ? "phone" : "email",
                  })
                }
                value={guestContact.preferredContactMethod}
              >
                <option value="email">Email</option>
                <option value="phone">Phone</option>
              </select>
            </label>
            <label className="brief-acceptance">
              <input
                checked={guestContact.permissionToContact}
                onChange={(event) =>
                  setGuestContact({
                    ...guestContact,
                    permissionToContact: event.target.checked,
                  })
                }
                type="checkbox"
              />
              <span>
                I give WiZrd Labs permission to contact me about this request.
              </span>
            </label>
            {guestContactError ? (
              <p className="inline-error" role="alert">
                {guestContactError}
              </p>
            ) : null}
            {guestContactNotice ? (
              <p role="status">{guestContactNotice}</p>
            ) : null}
            <div className="guest-approval-panel__actions">
              <button
                className="portal-button portal-button--quiet"
                onClick={() => setGuestApprovalOpen(false)}
                type="button"
              >
                Close
              </button>
              <button
                className="portal-button portal-button--primary"
                type="submit"
              >
                Check guest details
              </button>
            </div>
          </form>
        </section>
      ) : null}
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
