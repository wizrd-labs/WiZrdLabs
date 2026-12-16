import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(sourceDirectory, "project-draft.ts"), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;

const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const otherProjectId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const idempotencyKey = "11111111-1111-4111-8111-111111111111";
const otherIdempotencyKey = "22222222-2222-4222-8222-222222222222";

function createHarness(crypto = { randomUUID: () => idempotencyKey }) {
  const values = new Map();
  const failingWrites = new Set();
  const failingRemovals = new Set();
  const sessionStorage = {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (failingWrites.has(key)) {
        throw new Error("simulated storage write failure");
      }
      values.set(key, String(value));
    },
    removeItem(key) {
      if (failingRemovals.has(key)) {
        throw new Error("simulated storage removal failure");
      }
      values.delete(key);
    },
  };

  function loadModule() {
    const exports = {};
    vm.runInNewContext(compiled, {
      exports,
      window: { crypto, sessionStorage },
    });
    return exports;
  }

  const api = loadModule();
  const draftKey = api.getProjectDraftKey("service-x", "offer-y");
  return {
    api,
    draftKey,
    values,
    failingWrites,
    failingRemovals,
    loadModule,
    sidecarKey: `${draftKey}:pending-idempotency-key`,
    receiptKey: `${draftKey}:project-cleanup-receipt`,
  };
}

function savePendingDraft(harness, key = idempotencyKey) {
  harness.api.writeProjectDraft(harness.draftKey, {
    ...harness.api.createEmptyProjectDraft("service-x", "offer-y"),
    answers: { "business-type": "Consulting" },
    briefEdits: { goals: "Launch a customer portal" },
    acceptedAt: 123,
    idempotencyKey: key,
  });
}

function saveReceipt(harness, id = projectId, key = idempotencyKey) {
  harness.api.writeProjectCleanupReceipt(harness.draftKey, id, key);
}

test("consultation idempotency keys use secure random values without randomUUID", () => {
  const harness = createHarness({
    getRandomValues(bytes) {
      bytes.fill(0x11);
      return bytes;
    },
  });

  const firstKey = harness.api.getConsultationCreationKey(harness.draftKey);
  const secondKey = harness.api.getConsultationCreationKey(harness.draftKey);

  assert.match(firstKey, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(secondKey, firstKey);
});

test("receipt-write failure preserves the original brief and enables retry", () => {
  const harness = createHarness();
  savePendingDraft(harness);
  harness.failingWrites.add(harness.receiptKey);

  assert.throws(
    () => saveReceipt(harness),
    /simulated storage write failure/,
  );
  harness.failingWrites.clear();

  assert.equal(
    harness.api.getProjectDraftCleanupStatus(
      harness.draftKey,
      projectId,
      [],
      true,
    ),
    "retry-creation",
  );
  assert.equal(harness.values.get(harness.sidecarKey), idempotencyKey);
  const draft = harness.api.readProjectDraft(harness.draftKey);
  assert.equal(draft.serviceId, "service-x");
  assert.equal(draft.offerId, "offer-y");
  assert.equal(draft.answers["business-type"], "Consulting");
  assert.equal(draft.briefEdits.goals, "Launch a customer portal");
  assert.equal(draft.idempotencyKey, idempotencyKey);
});

test("returning to the brief replays the same request and cleans up its receipt", () => {
  const harness = createHarness();
  savePendingDraft(harness);
  const projectsByKey = new Map();
  const postProject = (request) => {
    const existing = projectsByKey.get(request.idempotencyKey);
    if (existing) {
      return JSON.stringify(existing.request) === JSON.stringify(request)
        ? { status: 200, project: existing.project }
        : { status: 409 };
    }

    const project = { id: projectId };
    projectsByKey.set(request.idempotencyKey, {
      project,
      request: JSON.parse(JSON.stringify(request)),
    });
    return { status: 201, project };
  };

  const originalDraft = harness.api.readProjectDraft(harness.draftKey);
  const firstRequest = {
    serviceId: originalDraft.serviceId,
    offerId: originalDraft.offerId,
    businessContext: {
      businessType: originalDraft.answers["business-type"],
      goals: originalDraft.briefEdits.goals,
    },
    idempotencyKey: originalDraft.idempotencyKey,
  };
  const firstResponse = postProject(firstRequest);
  assert.equal(firstResponse.status, 201);

  harness.failingWrites.add(harness.receiptKey);
  assert.throws(
    () => saveReceipt(harness, firstResponse.project.id, firstRequest.idempotencyKey),
    /simulated storage write failure/,
  );
  harness.failingWrites.clear();
  assert.equal(
    harness.api.getProjectDraftCleanupStatus(
      harness.draftKey,
      firstResponse.project.id,
      [],
      true,
    ),
    "retry-creation",
  );

  const retryDraft = harness.api.readProjectDraft(harness.draftKey);
  const retryRequest = {
    ...firstRequest,
    serviceId: retryDraft.serviceId,
    offerId: retryDraft.offerId,
    idempotencyKey: retryDraft.idempotencyKey,
  };
  assert.deepEqual(retryRequest, firstRequest);
  const replayResponse = postProject(retryRequest);
  assert.equal(replayResponse.status, 200);
  assert.equal(replayResponse.project.id, firstResponse.project.id);
  assert.equal(projectsByKey.size, 1);

  saveReceipt(harness, replayResponse.project.id, retryDraft.idempotencyKey);
  assert.equal(
    harness.api.clearProjectDraftWithCleanupReceipt(
      harness.draftKey,
      replayResponse.project.id,
    ),
    true,
  );
  assert.equal(harness.values.has(harness.sidecarKey), false);
  assert.equal(harness.values.has(harness.receiptKey), false);
});

test("missing or ambiguous pending keys remain fail-closed", () => {
  const harness = createHarness();
  assert.equal(
    harness.api.getProjectDraftCleanupStatus(
      harness.draftKey,
      projectId,
      [],
      true,
    ),
    "blocked",
  );

  savePendingDraft(harness);
  harness.values.set(harness.sidecarKey, "not-a-uuid");
  assert.equal(
    harness.api.getProjectDraftCleanupStatus(
      harness.draftKey,
      projectId,
      [],
      true,
    ),
    "blocked",
  );

  harness.values.set(harness.sidecarKey, otherIdempotencyKey);
  assert.equal(
    harness.api.getProjectDraftCleanupStatus(
      harness.draftKey,
      projectId,
      [],
      true,
    ),
    "blocked",
  );
});

test("receipt cleanup blocks mismatches and malformed receipts", () => {
  const wrongProject = createHarness();
  savePendingDraft(wrongProject);
  saveReceipt(wrongProject);
  assert.equal(
    wrongProject.api.clearProjectDraftWithCleanupReceipt(
      wrongProject.draftKey,
      otherProjectId,
    ),
    false,
  );
  assert.equal(wrongProject.values.has(wrongProject.sidecarKey), true);

  const wrongKey = createHarness();
  savePendingDraft(wrongKey, otherIdempotencyKey);
  saveReceipt(wrongKey);
  assert.equal(
    wrongKey.api.clearProjectDraftWithCleanupReceipt(
      wrongKey.draftKey,
      projectId,
    ),
    false,
  );
  assert.equal(wrongKey.values.has(wrongKey.receiptKey), true);

  const malformedReceipt = createHarness();
  savePendingDraft(malformedReceipt);
  malformedReceipt.values.set(malformedReceipt.receiptKey, "{malformed");
  assert.equal(
    malformedReceipt.api.getProjectDraftCleanupStatus(
      malformedReceipt.draftKey,
      projectId,
      [],
      true,
    ),
    "blocked",
  );
  assert.equal(
    malformedReceipt.api.clearProjectDraftWithCleanupReceipt(
      malformedReceipt.draftKey,
      projectId,
    ),
    false,
  );
});

test("storage cleanup failure preserves the key and receipt for retry", () => {
  const harness = createHarness();
  savePendingDraft(harness);
  saveReceipt(harness);
  harness.failingRemovals.add(harness.sidecarKey);

  assert.throws(
    () =>
      harness.api.clearProjectDraftWithCleanupReceipt(
        harness.draftKey,
        projectId,
      ),
    /simulated storage removal failure/,
  );
  assert.equal(harness.values.get(harness.sidecarKey), idempotencyKey);
  assert.equal(harness.values.has(harness.receiptKey), true);
  assert.equal(
    harness.api.getProjectDraftCleanupStatus(harness.draftKey, projectId),
    "retry",
  );
});

test("reload after pending-key removal retries by removing only the receipt", () => {
  const harness = createHarness();
  savePendingDraft(harness);
  saveReceipt(harness);

  harness.values.delete(harness.sidecarKey);
  const draft = JSON.parse(harness.values.get(harness.draftKey));
  delete draft.idempotencyKey;
  harness.values.set(harness.draftKey, JSON.stringify(draft));

  const apiAfterReload = harness.loadModule();
  assert.equal(
    apiAfterReload.getProjectDraftCleanupStatus(
      harness.draftKey,
      projectId,
      [],
      true,
    ),
    "retry",
  );
  assert.equal(
    apiAfterReload.clearProjectDraftWithCleanupReceipt(
      harness.draftKey,
      projectId,
    ),
    true,
  );
  assert.equal(harness.values.has(harness.sidecarKey), false);
  assert.equal(harness.values.has(harness.receiptKey), false);
});
