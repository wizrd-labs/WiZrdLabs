import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));

function loadModule(filename) {
  const source = readFileSync(join(sourceDirectory, filename), "utf8");
  const compiled = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports });
  return exports;
}

const contextApi = loadModule("project-context.ts");
const emptyDraft = {
  answers: {},
  notes: [],
  briefEdits: {},
  acceptedAt: null,
};

test("new projects start at revision zero and stored context is versioned", () => {
  const empty = contextApi.readStoredProjectContext(null);
  assert.equal(empty.ok, true);
  assert.equal(empty.revision, 0);

  const stored = contextApi.createStoredProjectContext(
    { ...emptyDraft, answers: { timing: "Autumn" } },
    1,
    "2026-12-16T08:00:00.000Z",
  );
  const read = contextApi.readStoredProjectContext(stored);
  assert.equal(read.ok, true);
  assert.equal(read.revision, 1);
  assert.equal(read.value.answers.timing, "Autumn");
  assert.equal(read.savedAt, "2026-12-16T08:00:00.000Z");
});

test("context validation rejects unknown, malformed, and oversized fields", () => {
  assert.equal(
    contextApi.parseProjectContextDraft({
      ...emptyDraft,
      status: "submitted",
    }).ok,
    false,
  );
  assert.equal(
    contextApi.parseProjectContextDraft({
      ...emptyDraft,
      answers: { goal: "x".repeat(4001) },
    }).ok,
    false,
  );
  assert.equal(
    contextApi.parseProjectContextDraft({
      ...emptyDraft,
      acceptedAt: "now",
    }).ok,
    false,
  );
  assert.equal(
    contextApi.parseProjectContextDraft({
      ...emptyDraft,
      notes: ["invalid\u0000text"],
    }).ok,
    false,
  );
  assert.equal(
    contextApi.parseProjectContextDraft({
      ...emptyDraft,
      briefEdits: { intro: "\ud800" },
    }).ok,
    false,
  );
});

test("legacy project context restores authored notes and answers", () => {
  const legacy = contextApi.readStoredProjectContext({
    businessAndCustomerContext: "Studio",
    goalsAndExpectedOutcomes: "Launch",
    projectOverview: "A new portal",
    consultationNotes: ["Keep the process simple"],
  });
  assert.equal(legacy.ok, true);
  assert.equal(legacy.revision, 0);
  assert.equal(legacy.value.answers["business-type"], "Studio");
  assert.equal(legacy.value.briefEdits["project-overview"], "A new portal");
  assert.equal(legacy.value.notes[0], "Keep the process simple");
});

test("an interrupted save can be recognized by matching its accepted payload", () => {
  const draft = {
    answers: { objective: "Launch" },
    notes: ["Customer note"],
    briefEdits: {},
    acceptedAt: null,
  };
  const saved = contextApi.createStoredProjectContext(
    draft,
    3,
    "2026-12-16T08:10:00.000Z",
  );
  const stored = contextApi.readStoredProjectContext(saved);
  assert.equal(contextApi.hasSameProjectContext(stored, draft), true);
  assert.equal(contextApi.hasSameProjectContext(stored, emptyDraft), false);
});
