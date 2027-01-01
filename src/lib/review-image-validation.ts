import "server-only";

import sharp from "sharp";
import { maxReviewPhotoBytes } from "@/lib/review-validation";

const imageFormats = {
  "image/jpeg": { extension: "jpg", format: "jpeg" },
  "image/png": { extension: "png", format: "png" },
  "image/webp": { extension: "webp", format: "webp" },
} as const;

export type NormalizedReviewPhoto = {
  bytes: Buffer;
  contentType: keyof typeof imageFormats;
  extension: string;
};

function isSupportedImageType(
  type: string,
): type is keyof typeof imageFormats {
  return Object.hasOwn(imageFormats, type);
}

function isInvalidImageData(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    /^(?:Input (?:buffer|file|image)|Vips[A-Za-z]*:)/.test(error.message)
  );
}

export async function normalizeReviewPhoto(
  file: File,
): Promise<NormalizedReviewPhoto | null> {
  if (
    !isSupportedImageType(file.type) ||
    file.size === 0 ||
    file.size > maxReviewPhotoBytes
  ) {
    return null;
  }

  const image = imageFormats[file.type];
  const input = Buffer.from(await file.arrayBuffer());
  try {
    const decoder = sharp(input, {
      animated: false,
      failOn: "error",
      limitInputPixels: 40_000_000,
    });
    const metadata = await decoder.metadata();
    if (
      metadata.format !== image.format ||
      !metadata.width ||
      !metadata.height
    ) {
      return null;
    }

    const bytes = await decoder.rotate().toFormat(image.format).toBuffer();
    if (bytes.byteLength > maxReviewPhotoBytes) {
      return null;
    }

    return {
      bytes,
      contentType: file.type,
      extension: image.extension,
    };
  } catch (error) {
    if (isInvalidImageData(error)) {
      return null;
    }
    throw error;
  }
}
