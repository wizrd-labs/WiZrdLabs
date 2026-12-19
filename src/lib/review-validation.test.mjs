import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getReviewPhotoExtension,
  maxReviewBodyLength,
  maxReviewLinks,
  parseReviewBody,
  parseReviewLinks,
} from "./review-validation.ts";

describe("review submission validation", () => {
  it("trims review text and rejects empty or oversized reviews", () => {
    assert.deepEqual(parseReviewBody("  Helpful team.  "), {
      ok: true,
      value: "Helpful team.",
    });
    assert.equal(parseReviewBody(" \n ").ok, false);
    assert.equal(parseReviewBody("x".repeat(maxReviewBodyLength + 1)).ok, false);
  });

  it("accepts only a bounded list of absolute HTTP(S) links", () => {
    assert.deepEqual(parseReviewLinks([" https://example.com/path "]), {
      ok: true,
      value: ["https://example.com/path"],
    });
    assert.equal(parseReviewLinks(["javascript:alert(1)"]).ok, false);
    assert.equal(parseReviewLinks(["https://example.com", 42]).ok, false);
    assert.equal(
      parseReviewLinks(
        Array.from({ length: maxReviewLinks + 1 }, () => "https://example.com"),
      ).ok,
      false,
    );
  });

  it("allows only supported review-photo formats", () => {
    assert.equal(getReviewPhotoExtension("image/jpeg"), "jpg");
    assert.equal(getReviewPhotoExtension("image/svg+xml"), null);
  });
});
