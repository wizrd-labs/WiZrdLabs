"use client";

import Link from "next/link";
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

export function ReviewComposer({ authorName }: ReviewComposerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [review, setReview] = useState("");
  const [links, setLinks] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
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

  function openDialog() {
    setReview("");
    setLinks("");
    setPhotos([]);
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
        setMessage(errorMessage ?? "Your review could not be published. Please try again.");
        return;
      }

      setMessage("Your review is now live.");
      setIsSuccess(true);
      setReview("");
      setLinks("");
      setPhotos([]);
      setIsOpen(false);
    } catch {
      setMessage("Your review could not be published. Check your connection and try again.");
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
          {message}{" "}
          {isSuccess ? <Link href="/reviews">View all reviews</Link> : null}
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
            Your review, links, and photos will be visible to everyone on the
            reviews page as {authorName}.
          </p>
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
              disabled={isSubmitting || !review.trim()}
              type="submit"
            >
              {isSubmitting ? "Publishing…" : "Publish review"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
