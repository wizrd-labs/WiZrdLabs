import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { File } from "node:buffer";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(new URL("./route.ts", import.meta.url), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;

const projectId = "f3b2fb8d-1d2c-4a46-9e2e-6b53381703d6";
const customerId = "7cda5d9c-9e1d-4c44-960d-2a1888300f12";
const project = {
  id: projectId,
  customer_id: customerId,
  status: "completed",
};

function loadRoute({
  user = {
    id: customerId,
    email: "customer@example.com",
    user_metadata: {},
  },
  projectRow = project,
  existingReview = null,
  insertError = null,
  uploadError = null,
  feedRows = [],
  signingError = null,
  normalizePhoto = async (file) => ({
    bytes: Buffer.from("decoded image"),
    contentType: file.type,
    extension: file.type === "image/png" ? "png" : "jpg",
  }),
} = {}) {
  const calls = {
    projectFilters: [],
    inserted: null,
    uploaded: [],
    removed: [],
    signed: [],
    cursor: null,
    limit: null,
    publicFilters: [],
  };
  const customerClient = {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
    },
    from(table) {
      const filters = [];
      return {
        select() {
          return this;
        },
        eq(column, value) {
          filters.push([column, value]);
          return this;
        },
        async maybeSingle() {
          if (table === "projects") {
            calls.projectFilters = filters;
            const matches = projectRow &&
              filters.every(([column, value]) => projectRow[column] === value);
            return { data: matches ? projectRow : null, error: null };
          }
          if (table === "profiles") {
            return { data: { display_name: "Customer Name" }, error: null };
          }
          throw new Error(`Unexpected customer table: ${table}`);
        },
      };
    },
  };

  const serviceClient = {
    from(table) {
      if (table !== "customer_reviews") {
        throw new Error(`Unexpected service table: ${table}`);
      }
      const filters = [];
      let limit = feedRows.length;
      let cursorOffset = 0;
      const query = {
        select() {
          return this;
        },
        eq(column, value) {
          filters.push([column, value]);
          return this;
        },
        in() {
          return this;
        },
        order() {
          return this;
        },
        limit(value) {
          limit = value;
          calls.limit = value;
          return this;
        },
        or(value) {
          calls.cursor = value;
          cursorOffset = 12;
          return this;
        },
        async maybeSingle() {
          return { data: existingReview, error: null };
        },
        insert(row) {
          calls.inserted = row;
          return Promise.resolve({ error: insertError });
        },
        then(resolve, reject) {
          calls.publicFilters = filters;
          const approvedRows = filters.some(
            ([column, value]) => column === "status" && value === "approved",
          )
            ? feedRows.filter((review) => review.status === "approved")
            : feedRows;
          return Promise.resolve({
            data: approvedRows.slice(cursorOffset, cursorOffset + limit),
            error: null,
          }).then(resolve, reject);
        },
      };
      return query;
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, "customer-review-photos");
        return {
          async upload(path, bytes, options) {
            calls.uploaded.push({ path, bytes, options });
            return { error: uploadError };
          },
          async remove(paths) {
            calls.removed.push(paths);
            return { error: null };
          },
          async createSignedUrl(path, lifetime) {
            calls.signed.push({ path, lifetime });
            return {
              data: { signedUrl: `https://storage.example/signed/${path}` },
              error: signingError,
            };
          },
        };
      },
    },
  };

  const exports = {};
  vm.runInNewContext(compiled, {
    Buffer,
    File,
    Response,
    URL,
    exports,
    require(name) {
      if (name === "node:crypto") return { randomUUID };
      if (name === "@/lib/supabase/server") {
        return { createClient: async () => customerClient };
      }
      if (name === "@/lib/supabase/service-role") {
        return { createServiceRoleClient: () => serviceClient };
      }
      if (name === "@/lib/review-validation") {
        return {
          maxReviewPhotoBytes: 5 * 1024 * 1024,
          maxReviewPhotos: 4,
          parseReviewBody(value) {
            const normalized = typeof value === "string" ? value.trim() : "";
            return normalized
              ? { ok: true, value: normalized }
              : { ok: false, message: "Invalid review text." };
          },
          parseReviewLinks(value) {
            return Array.isArray(value) &&
              value.every(
                (link) =>
                  typeof link === "string" &&
                  /^https?:\/\/.+/.test(link),
              )
              ? { ok: true, value }
              : { ok: false, message: "Invalid review links." };
          },
          parseReviewProjectId(value) {
            return value === projectId
              ? { ok: true, value }
              : { ok: false, message: "Choose a completed project." };
          },
        };
      }
      if (name === "@/lib/review-image-validation") {
        return { normalizeReviewPhoto: normalizePhoto };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });

  return { get: exports.GET, post: exports.POST, calls };
}

function submissionRequest({
  project_id = projectId,
  review = "A thoughtful review.",
  links = [],
  photos = [],
  extraFields = [],
} = {}) {
  const formData = new FormData();
  formData.set("project_id", project_id);
  formData.set("review", review);
  formData.set("links", JSON.stringify(links));
  for (const [name, value] of extraFields) {
    formData.set(name, value);
  }
  for (const photo of photos) {
    formData.append("photos", photo);
  }
  return new Request("https://local.test/api/reviews", {
    method: "POST",
    headers: { origin: "https://local.test" },
    body: formData,
  });
}

test("review submission requires a verified customer", async () => {
  const { post, calls } = loadRoute({ user: null });
  const response = await post(submissionRequest());
  assert.equal(response.status, 401);
  assert.equal(calls.inserted, null);
});

test("review submission rejects anonymous authentication sessions", async () => {
  const { post, calls } = loadRoute({
    user: {
      id: customerId,
      is_anonymous: true,
      user_metadata: {},
    },
  });
  const response = await post(submissionRequest());
  assert.equal(response.status, 401);
  assert.equal(calls.inserted, null);
});

test("review submission rejects projects not owned by the customer", async () => {
  const { post, calls } = loadRoute({
    projectRow: { ...project, customer_id: "another-customer" },
  });
  const response = await post(submissionRequest());
  assert.equal(response.status, 400);
  assert.deepEqual(calls.projectFilters, [
    ["id", projectId],
    ["customer_id", customerId],
    ["status", "completed"],
  ]);
  assert.equal(calls.inserted, null);
});

test("review submission rejects projects that are not completed", async () => {
  const { post } = loadRoute({
    projectRow: { ...project, status: "active" },
  });
  const response = await post(submissionRequest());
  assert.equal(response.status, 400);
});

test("valid review submissions are pending and ignore browser moderation fields", async () => {
  const { post, calls } = loadRoute();
  const response = await post(
    submissionRequest({
      extraFields: [
        ["status", "approved"],
        ["moderated_at", "2026-01-01T00:00:00Z"],
        ["customer_id", "another-customer"],
      ],
    }),
  );
  const payload = await response.json();

  assert.equal(response.status, 201);
  assert.equal(payload.submitted, true);
  assert.equal(payload.message, "Your review has been submitted for approval.");
  assert.equal(calls.inserted.status, "pending");
  assert.equal(calls.inserted.customer_id, customerId);
  assert.equal(calls.inserted.project_id, projectId);
  assert.equal("moderated_at" in calls.inserted, false);
});

test("duplicate project submissions are rejected before photo uploads", async () => {
  const { post, calls } = loadRoute({
    existingReview: { id: "existing-review" },
  });
  const response = await post(
    submissionRequest({
      photos: [new File(["image"], "photo.png", { type: "image/png" })],
    }),
  );
  assert.equal(response.status, 409);
  assert.equal(calls.uploaded.length, 0);
});

test("review text and links are validated before insertion", async () => {
  const invalidText = loadRoute();
  assert.equal(
    (await invalidText.post(submissionRequest({ review: " " }))).status,
    400,
  );
  assert.equal(invalidText.calls.inserted, null);

  const invalidLinks = loadRoute();
  assert.equal(
    (
      await invalidLinks.post(
        submissionRequest({ links: ["javascript:alert(1)"] }),
      )
    ).status,
    400,
  );
  assert.equal(invalidLinks.calls.inserted, null);
});

test("review API rejects image content that the image decoder cannot verify", async () => {
  const { post, calls } = loadRoute({ normalizePhoto: async () => null });
  const response = await post(
    submissionRequest({
      photos: [new File(["not an image"], "spoof.png", { type: "image/png" })],
    }),
  );
  assert.equal(response.status, 400);
  assert.equal(calls.uploaded.length, 0);
});

test("review photo upload failures clean up attempted object paths", async () => {
  const { post, calls } = loadRoute({
    uploadError: { message: "storage failure" },
  });
  const response = await post(
    submissionRequest({
      photos: [new File(["image"], "photo.png", { type: "image/png" })],
    }),
  );
  assert.equal(response.status, 500);
  assert.equal(calls.uploaded.length, 1);
  assert.deepEqual(Array.from(calls.removed[0]), [calls.uploaded[0].path]);
  assert.ok(calls.uploaded[0].path.startsWith(`${customerId}/`));
  assert.equal(calls.uploaded[0].options.upsert, false);
});

test("review insert failures clean up uploaded private photos", async () => {
  const { post, calls } = loadRoute({
    insertError: { code: "XX000" },
  });
  const response = await post(
    submissionRequest({
      photos: [new File(["image"], "photo.png", { type: "image/png" })],
    }),
  );
  assert.equal(response.status, 500);
  assert.equal(calls.removed.length, 1);
  assert.deepEqual(Array.from(calls.removed[0]), [calls.uploaded[0].path]);
});

test("public review feed returns only approved fields and signs only approved photos", async () => {
  const { get, calls } = loadRoute({
    feedRows: [
      {
        id: "approved-id",
        status: "approved",
        customer_id: "private-customer-id",
        author_name: "Approved customer",
        body: "Public words",
        links: [],
        photo_paths: [`${customerId}/approved.jpg`],
        created_at: "2026-01-02T00:00:00Z",
      },
      {
        id: "pending-id",
        status: "pending",
        photo_paths: [`${customerId}/pending.jpg`],
      },
      {
        id: "rejected-id",
        status: "rejected",
        photo_paths: [`${customerId}/rejected.jpg`],
      },
    ],
  });
  const response = await get(new Request("https://local.test/api/reviews"));
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(payload.reviews.map((review) => review.id), ["approved-id"]);
  assert.deepEqual(calls.publicFilters, [["status", "approved"]]);
  assert.deepEqual(calls.signed.map(({ path }) => path), [
    `${customerId}/approved.jpg`,
  ]);
  assert.equal(calls.signed[0].lifetime, 300);
  assert.equal("customer_id" in payload.reviews[0], false);
  assert.equal("status" in payload.reviews[0], false);
  assert.equal("photo_paths" in payload.reviews[0], false);
  assert.match(payload.reviews[0].photo_urls[0], /signed/);
});

test("public review feed uses bounded keyset pagination", async () => {
  const feedRows = Array.from({ length: 13 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    status: "approved",
    author_name: `Customer ${index}`,
    body: "Review",
    links: [],
    photo_paths: [],
    created_at: `2026-01-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
  }));
  const firstPage = loadRoute({ feedRows });
  const firstResponse = await firstPage.get(
    new Request("https://local.test/api/reviews"),
  );
  const firstPayload = await firstResponse.json();
  assert.equal(firstPayload.reviews.length, 12);
  assert.equal(firstPayload.hasMore, true);
  assert.equal(firstPage.calls.limit, 13);

  const last = firstPayload.reviews.at(-1);
  const secondPage = loadRoute({ feedRows });
  const secondResponse = await secondPage.get(
    new Request(
      `https://local.test/api/reviews?before=${encodeURIComponent(last.created_at)}&id=${last.id}`,
    ),
  );
  const secondPayload = await secondResponse.json();
  assert.equal(secondPayload.reviews.length, 1);
  assert.equal(secondPayload.hasMore, false);
  assert.match(secondPage.calls.cursor, /created_at\.lt\./);
});

test("review submission rejects cross-origin requests and oversized streamed bodies", async () => {
  const crossOrigin = loadRoute();
  const crossOriginResponse = await crossOrigin.post(
    new Request("https://local.test/api/reviews", {
      method: "POST",
      headers: { origin: "https://attacker.test" },
      body: new FormData(),
    }),
  );
  assert.equal(crossOriginResponse.status, 403);

  const oversized = loadRoute();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(21 * 1024 * 1024 + 1));
      controller.close();
    },
  });
  const oversizedResponse = await oversized.post(
    new Request("https://local.test/api/reviews", {
      method: "POST",
      headers: {
        origin: "https://local.test",
        "content-type": "multipart/form-data; boundary=bounded",
      },
      body,
      duplex: "half",
    }),
  );
  assert.equal(oversizedResponse.status, 413);
});
