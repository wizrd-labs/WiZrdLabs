import assert from "node:assert/strict";
import { File } from "node:buffer";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import sharp from "sharp";
import typescript from "typescript";

const source = readFileSync(
  new URL("./review-image-validation.ts", import.meta.url),
  "utf8",
);
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const exports = {};
vm.runInNewContext(compiled, {
  Buffer,
  File,
  exports,
  require(name) {
    if (name === "server-only") return {};
    if (name === "sharp") return sharp;
    if (name === "@/lib/review-validation") {
      return { maxReviewPhotoBytes: 5 * 1024 * 1024 };
    }
    throw new Error(`Unexpected dependency: ${name}`);
  },
});

const { normalizeReviewPhoto } = exports;

test("review image validation decodes and normalizes supported image content", async () => {
  const png = await sharp({
    create: {
      width: 2,
      height: 2,
      channels: 3,
      background: { r: 12, g: 34, b: 56 },
    },
  })
    .png()
    .toBuffer();
  const normalized = await normalizeReviewPhoto(
    new File([png], "review.png", { type: "image/png" }),
  );

  assert.equal(normalized?.contentType, "image/png");
  assert.equal(normalized?.extension, "png");
  assert.equal((await sharp(normalized.bytes).metadata()).format, "png");
});

test("review image validation rejects invalid bytes and mismatched MIME types", async () => {
  const jpeg = await sharp({
    create: {
      width: 1,
      height: 1,
      channels: 3,
      background: { r: 20, g: 30, b: 40 },
    },
  })
    .jpeg()
    .toBuffer();

  assert.equal(
    await normalizeReviewPhoto(
      new File(["not an image"], "invalid.png", { type: "image/png" }),
    ),
    null,
  );
  assert.equal(
    await normalizeReviewPhoto(
      new File([jpeg], "mismatch.png", { type: "image/png" }),
    ),
    null,
  );
});

test("review image validation rejects files larger than five MiB", async () => {
  const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", {
    type: "image/png",
  });
  assert.equal(await normalizeReviewPhoto(oversized), null);
});
