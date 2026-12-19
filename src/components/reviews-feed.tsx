"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Tables } from "@/lib/supabase/database.types";

type Review = Pick<
  Tables<"customer_reviews">,
  "id" | "author_name" | "body" | "links" | "photo_paths" | "created_at"
>;

type ReviewPage = {
  hasMore: boolean;
  reviews: Review[];
};

const reviewPhotoBucket = "customer-review-photos";
const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "long",
  timeZone: "UTC",
});

function isReview(value: unknown): value is Review {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const review = value as Record<string, unknown>;
  return (
    typeof review.id === "string" &&
    typeof review.author_name === "string" &&
    typeof review.body === "string" &&
    typeof review.created_at === "string" &&
    Array.isArray(review.links) &&
    review.links.every((link) => typeof link === "string") &&
    Array.isArray(review.photo_paths) &&
    review.photo_paths.every((path) => typeof path === "string")
  );
}

function readReviewPage(value: unknown): ReviewPage | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const page = value as Record<string, unknown>;
  if (
    typeof page.hasMore !== "boolean" ||
    !Array.isArray(page.reviews) ||
    !page.reviews.every(isReview)
  ) {
    return null;
  }
  return { hasMore: page.hasMore, reviews: page.reviews };
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase() ?? "")
    .join("");
}

function getLinkLabel(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

function getPublicPhotoUrl(baseUrl: string, path: string): string {
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${reviewPhotoBucket}/${encodedPath}`;
}

async function fetchReviewPage(cursor?: Review): Promise<ReviewPage> {
  const params = new URLSearchParams();
  if (cursor) {
    params.set("before", cursor.created_at);
    params.set("id", cursor.id);
  }

  const query = params.toString();
  const response = await fetch(`/api/reviews${query ? `?${query}` : ""}`);
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Reviews could not be loaded. Please try again.";
    throw new Error(message);
  }

  const page = readReviewPage(payload);
  if (!page) {
    throw new Error("Reviews could not be loaded. Please try again.");
  }
  return page;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Reviews could not be loaded. Please try again.";
}

export function ReviewsFeed() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadInitialPage() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const page = await fetchReviewPage();
      setReviews(page.reviews);
      setHasMore(page.hasMore);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetchReviewPage()
      .then((page) => {
        if (active) {
          setReviews(page.reviews);
          setHasMore(page.hasMore);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLoadMore() {
    const lastReview = reviews.at(-1);
    if (!lastReview || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);
    setErrorMessage(null);
    try {
      const page = await fetchReviewPage(lastReview);
      setReviews((current) => [...current, ...page.reviews]);
      setHasMore(page.hasMore);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  }

  const supabaseConfig = getSupabasePublicConfig();

  return (
    <section aria-labelledby="reviews-title" className="reviews-screen">
      <header className="reviews-screen__header">
        <div>
          <p className="screen-eyebrow">CUSTOMER STORIES</p>
          <h1 id="reviews-title">Reviews from our community</h1>
          <p className="reviews-screen__intro">
            Real words and work shared by people who have worked with WiZrd Labs.
          </p>
        </div>
        <Link
          className="portal-button portal-button--primary reviews-screen__share"
          href="/account"
        >
          Share your review
          <span aria-hidden="true">↗</span>
        </Link>
      </header>

      {isLoading ? (
        <p className="reviews-screen__status" role="status">
          Loading reviews…
        </p>
      ) : errorMessage && reviews.length === 0 ? (
        <div className="reviews-screen__empty">
          <h2>Reviews aren’t available right now.</h2>
          <p>{errorMessage}</p>
          <button
            className="portal-button portal-button--quiet"
            onClick={() => void loadInitialPage()}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="reviews-screen__empty">
          <h2>Be the first to share your experience.</h2>
          <p>Customer reviews will appear here after they are published.</p>
          <Link className="portal-button portal-button--quiet" href="/account">
            Share a review
          </Link>
        </div>
      ) : (
        <>
          {errorMessage ? (
            <p className="reviews-screen__error" role="status">
              {errorMessage}
            </p>
          ) : null}
          <ol className="reviews-feed">
            {reviews.map((review) => {
              const photoUrls =
                supabaseConfig === null
                  ? []
                  : review.photo_paths.map((path) =>
                      getPublicPhotoUrl(supabaseConfig.url, path),
                    );

              return (
                <li className="reviews-feed__item" key={review.id}>
                  <article className="review-card">
                    <header className="review-card__header">
                      <span aria-hidden="true" className="review-card__avatar">
                        {getInitials(review.author_name) || "W"}
                      </span>
                      <div className="review-card__identity">
                        <h2>{review.author_name}</h2>
                        <time dateTime={review.created_at}>
                          {dateFormatter.format(new Date(review.created_at))}
                        </time>
                      </div>
                      <span className="review-card__label">Customer review</span>
                    </header>
                    <p className="review-card__body">{review.body}</p>
                    {review.links.length > 0 ? (
                      <ul aria-label="Links shared with this review" className="review-card__links">
                        {review.links.map((link) => (
                          <li key={link}>
                            <a href={link} rel="noreferrer" target="_blank">
                              <span aria-hidden="true">↗</span>
                              {getLinkLabel(link)}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {photoUrls.length > 0 ? (
                      <div className="review-card__photos">
                        {photoUrls.map((photoUrl, index) => (
                          <a
                            aria-label={`Open photo ${index + 1} shared by ${review.author_name}`}
                            className="review-card__photo"
                            href={photoUrl}
                            key={review.photo_paths[index]}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <Image
                              alt={`Photo ${index + 1} shared with ${review.author_name}’s review`}
                              height={600}
                              loading="lazy"
                              src={photoUrl}
                              unoptimized
                              width={800}
                            />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ol>
          {hasMore ? (
            <div className="reviews-screen__more">
              <button
                className="portal-button portal-button--quiet"
                disabled={isLoadingMore}
                onClick={handleLoadMore}
                type="button"
              >
                {isLoadingMore ? "Loading…" : "Load more reviews"}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
