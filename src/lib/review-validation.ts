export const maxReviewPhotos = 4;
export const maxReviewPhotoBytes = 5 * 1024 * 1024;
export const maxReviewLinks = 5;
export const maxReviewLinkLength = 2048;
export const maxReviewBodyLength = 2000;

export const reviewPhotoTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export function getReviewPhotoExtension(type: string): string | null {
  return (
    Object.entries(reviewPhotoTypes).find(([mimeType]) => mimeType === type)?.[1] ??
    null
  );
}

type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export function parseReviewProjectId(value: unknown): ValidationResult<string> {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    return {
      ok: false,
      message: "Choose one of your completed projects.",
    };
  }

  return { ok: true, value: value.toLowerCase() };
}

export function parseReviewBody(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, message: "Write a few words before sharing your review." };
  }

  const body = value.trim();
  if (!body) {
    return { ok: false, message: "Write a few words before sharing your review." };
  }
  if (body.length > maxReviewBodyLength) {
    return {
      ok: false,
      message: `Reviews must be ${maxReviewBodyLength} characters or fewer.`,
    };
  }
  if (body.includes("\0")) {
    return { ok: false, message: "The review contains unsupported characters." };
  }

  return { ok: true, value: body };
}

export function parseReviewLinks(value: unknown): ValidationResult<string[]> {
  if (
    !Array.isArray(value) ||
    value.some((link) => typeof link !== "string")
  ) {
    return {
      ok: false,
      message: "Review links must be provided as a list of web addresses.",
    };
  }

  const links = value.map((link: string) => link.trim()).filter(Boolean);
  if (links.length > maxReviewLinks) {
    return {
      ok: false,
      message: `Add up to ${maxReviewLinks} links.`,
    };
  }

  for (const link of links) {
    if (link.length > maxReviewLinkLength || link.includes("\0")) {
      return {
        ok: false,
        message: "Each link must be 2,048 characters or fewer.",
      };
    }

    try {
      const url = new URL(link);
      if (
        (url.protocol !== "http:" && url.protocol !== "https:") ||
        !url.hostname ||
        url.username ||
        url.password
      ) {
        return {
          ok: false,
          message: "Enter full http:// or https:// web links, one per line.",
        };
      }
    } catch {
      return {
        ok: false,
        message: "Enter full http:// or https:// web links, one per line.",
      };
    }
  }

  return { ok: true, value: links };
}
