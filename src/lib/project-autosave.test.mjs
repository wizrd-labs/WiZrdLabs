import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(sourceDirectory, "project-autosave.ts"), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports, fetch });
const api = exports;
const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const draft = {
  answers: { objective: "Launch" },
  notes: ["Customer-authored note"],
  briefEdits: { "project-overview": "Portal" },
  acceptedAt: null,
};

test("autosave sends a versioned project-context update and confirms its server revision", async () => {
  let requestUrl = "";
  let requestOptions;
  const result = await api.saveProjectContext(
    projectId,
    2,
    draft,
    async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return Response.json({
        projectId,
        context: {
          version: 1,
          revision: 3,
          savedAt: "2026-12-16T08:20:00.000Z",
        },
        updatedAt: "2026-12-16T08:20:00.000Z",
      });
    },
  );
  assert.equal(requestUrl, `/api/projects/${projectId}/context`);
  assert.equal(requestOptions.method, "PATCH");
  assert.equal(JSON.parse(requestOptions.body).expectedRevision, 2);
  assert.equal(result.ok, true);
  assert.equal(result.revision, 3);
});

test("failed autosave responses retain an explicit failure for local recovery", async () => {
  const result = await api.saveProjectContext(
    projectId,
    0,
    draft,
    async () =>
      Response.json(
        { error: "A newer project version was saved elsewhere." },
        { status: 409 },
      ),
  );
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
  assert.match(result.message, /newer project version/);
});

test("a delayed older save response cannot be applied over newer edits", () => {
  assert.equal(api.isLatestAutosaveResult(4, 5), false);
  assert.equal(api.isLatestAutosaveResult(5, 5), true);
});
