"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  maxReviewBodyLength,
  maxReviewPhotoBytes,
  maxReviewPhotos,
  parseReviewBody,
  parseReviewLinks,
  reviewPhotoTypes,
} from "@/lib/review-validation";

type ReviewComposerProps = {
  authorName: string;
};

type ReviewProject = {
  id: string;
  service_name: string;
  offer_name: string;
  created_at: string;
  already_submitted: boolean;
};

function readReviewProjects(value: unknown): ReviewProject[] | null {
  if (typeof value !== "object" || value === null || !("projects" in value)) {
    return null;
  }
  const projects = value.projects;
  if (!Array.isArray(projects)) {
    return null;
  }

  const validProjects = projects.filter(
    (project): project is ReviewProject =>
      typeof project === "object" &&
      project !== null &&
      "id" in project &&
      typeof project.id === "string" &&
      "service_name" in project &&
      typeof project.service_name === "string" &&
      "offer_name" in project &&
      typeof project.offer_name === "string" &&
      "created_at" in project &&
      typeof project.created_at === "string" &&
      "already_submitted" in project &&
      typeof project.already_submitted === "boolean",
  );
  return validProjects.length === projects.length ? validProjects : null;
}

export function ReviewComposer({ authorName }: ReviewComposerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [review, setReview] = useState("");
  const [links, setLinks] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [projects, setProjects] = useState<ReviewProject[]>([]);
  const [projectId, setProjectId] = useState("");
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [projectLoadAttempt, setProjectLoadAttempt] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reviewInputRef = useRef<HTMLTextAreaElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
      reviewInputRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      triggerRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    void fetch("/api/reviews/projects")
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const errorMessage =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Completed projects could not be loaded.";
          throw new Error(errorMessage);
        }

        const loadedProjects = readReviewProjects(result);
        if (!loadedProjects) {
          throw new Error("Completed projects could not be loaded.");
        }
        return loadedProjects;
      })
      .then((loadedProjects) => {
        if (active) {
          setProjects(loadedProjects);
          setProjectId(
            loadedProjects.find((project) => !project.already_submitted)?.id ??
              "",
          );
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setProjectsError(
            error instanceof Error
              ? error.message
              : "Completed projects could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingProjects(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, projectLoadAttempt]);

  function openDialog() {
    setReview("");
    setLinks("");
    setPhotos([]);
    setProjects([]);
    setProjectId("");
    setProjectsError(null);
    setIsLoadingProjects(true);
    setMessage(null);
    setIsSuccess(false);
    setIsOpen(true);
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selectedPhotos = Array.from(input.files ?? []);
    input.value = "";
    if (selectedPhotos.length === 0) {
      return;
    }

    if (photos.length + selectedPhotos.length > maxReviewPhotos) {
      setMessage(`Add up to ${maxReviewPhotos} photos.`);
      return;
    }
    if (
      selectedPhotos.some(
        (photo) =>
          photo.size === 0 ||
          photo.size > maxReviewPhotoBytes ||
          !Object.hasOwn(reviewPhotoTypes, photo.type),
      )
    ) {
      setMessage("Choose JPEG, PNG, or WebP images that are 5 MB or smaller each.");
      return;
    }

    setMessage(null);
    setPhotos((current) => [...current, ...selectedPhotos]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setIsSuccess(false);

    const parsedReview = parseReviewBody(review);
    if (!parsedReview.ok) {
      setMessage(parsedReview.message);
      return;
    }

    const parsedLinks = parseReviewLinks(
      links.split(/\r?\n/).map((link) => link.trim()).filter(Boolean),
    );
    if (!parsedLinks.ok) {
      setMessage(parsedLinks.message);
      return;
    }

    const formData = new FormData();
    formData.set("project_id", projectId);
    formData.set("review", parsedReview.value);
    formData.set("links", JSON.stringify(parsedLinks.value));
    photos.forEach((photo) => formData.append("photos", photo));

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json().catch(() => null);
      const errorMessage =
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        typeof result.error === "string"
          ? result.error
          : null;

      if (!response.ok) {
        setMessage(errorMessage ?? "Your review could not be submitted. Please try again.");
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("submitted" in result) ||
        result.submitted !== true
      ) {
        setMessage("Your review could not be submitted. Please try again.");
        return;
      }

      setMessage("Your review has been submitted for approval.");
      setIsSuccess(true);
      setReview("");
      setLinks("");
      setPhotos([]);
      setIsOpen(false);
    } catch {
      setMessage("Your review could not be submitted. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="account-share-review-wrap">
      <button
        className="portal-button portal-button--primary account-share-review"
        onClick={openDialog}
        ref={triggerRef}
        type="button"
      >
        Share your review
        <span aria-hidden="true">↗</span>
      </button>
      {message && !isOpen ? (
        <p
          className={`account-profile__message${isSuccess ? "" : " account-profile__message--error"}`}
          role="status"
        >
          {message}
        </p>
      ) : null}
      <dialog
        aria-labelledby="account-review-dialog-title"
        className="account-name-dialog account-review-dialog"
        onCancel={() => setIsOpen(false)}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            setIsOpen(false);
          }
        }}
        ref={dialogRef}
      >
        <form className="account-name-dialog__form" onSubmit={handleSubmit}>
          <header className="account-name-dialog__header">
            <h2 id="account-review-dialog-title">Share your review</h2>
            <button
              aria-label="Close review editor"
              className="account-name-dialog__close"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <p className="review-composer__privacy">
            Your review will be submitted as {authorName}. It will appear on the
            reviews page only after approval.
          </p>
          {isLoadingProjects ? (
            <p className="account-profile__message" role="status">
              Loading your completed projects…
            </p>
          ) : projectsError ? (
            <div>
              <p className="account-profile__message account-profile__message--error" role="status">
                {projectsError}
              </p>
              <button
                className="portal-button portal-button--quiet"
                onClick={() => {
                  setProjectsError(null);
                  setIsLoadingProjects(true);
                  setProjectLoadAttempt((attempt) => attempt + 1);
                }}
                type="button"
              >
                Try loading projects again
              </button>
            </div>
          ) : projects.length === 0 ? (
            <p className="account-profile__message" role="status">
              Reviews can be submitted after a project is completed.
            </p>
          ) : !projects.some((project) => !project.already_submitted) ? (
            <p className="account-profile__message" role="status">
              You have already submitted a review for each completed project.
            </p>
          ) : (
            <label className="account-name-dialog__field" htmlFor="account-review-project">
              <span>Completed project</span>
              <select
                id="account-review-project"
                onChange={(event) => setProjectId(event.target.value)}
                required
                value={projectId}
              >
                {projects.some((project) => !project.already_submitted) ? (
                  <option disabled value="">
                    Select a completed project
                  </option>
                ) : null}
                {projects.map((project) => (
                  <option
                    disabled={project.already_submitted}
                    key={project.id}
                    value={project.id}
                  >
                    {project.service_name} — {project.offer_name}
                    {project.already_submitted ? " (review submitted)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="account-name-dialog__field" htmlFor="account-review">
            <span>What would you like to share about working with WiZrd Labs?</span>
            <textarea
              id="account-review"
              maxLength={maxReviewBodyLength}
              onChange={(event) => setReview(event.target.value)}
              placeholder="Write your review…"
              ref={reviewInputRef}
              required
              rows={5}
              value={review}
            />
          </label>
          <label
            className="account-name-dialog__field"
            htmlFor="account-review-links"
          >
            <span>Links to include (optional, one per line)</span>
            <textarea
              id="account-review-links"
              onChange={(event) => setLinks(event.target.value)}
              placeholder={"https://example.com\nhttps://another-example.com"}
              rows={2}
              value={links}
            />
          </label>
          <div className="account-review-photos">
            <input
              accept="image/jpeg,image/png,image/webp"
              aria-label="Choose review photos"
              className="visually-hidden"
              multiple
              onChange={handlePhotoChange}
              ref={photosInputRef}
              tabIndex={-1}
              type="file"
            />
            <button
              className="portal-button portal-button--quiet"
              disabled={isSubmitting || photos.length >= maxReviewPhotos}
              onClick={() => photosInputRef.current?.click()}
              type="button"
            >
              Add photos
              <span aria-hidden="true">＋</span>
            </button>
            <span className="account-review-photos__hint">
              Up to {maxReviewPhotos} JPEG, PNG, or WebP images, 5 MB each
            </span>
            {photos.length > 0 ? (
              <ul className="account-review-photos__list">
                {photos.map((photo, index) => (
                  <li key={`${photo.name}-${photo.lastModified}-${index}`}>
                    <span>{photo.name}</span>
                    <button
                      aria-label={`Remove ${photo.name}`}
                      className="account-review-photos__remove"
                      disabled={isSubmitting}
                      onClick={() =>
                        setPhotos((current) =>
                          current.filter((_, photoIndex) => photoIndex !== index),
                        )
                      }
                      type="button"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {message && isOpen ? (
            <p className="account-profile__message account-profile__message--error" role="status">
              {message}
            </p>
          ) : null}
          <div className="account-name-dialog__actions">
            <button
              className="portal-button portal-button--quiet"
              disabled={isSubmitting}
              onClick={() => setIsOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="portal-button portal-button--primary"
              disabled={
                isSubmitting ||
                isLoadingProjects ||
                Boolean(projectsError) ||
                !projectId ||
                !review.trim()
              }
              type="submit"
            >
              {isSubmitting ? "Submitting…" : "Submit for approval"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
