import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(
  join(sourceDirectory, "consultation-entry.ts"),
  "utf8",
);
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
const service = { id: "website-development" };
const offer = { id: "starter", kind: "package" };
const key = "11111111-1111-4111-8111-111111111111";

test("consultation entry creates once and replays the same idempotent project", async () => {
  const requests = [];
  let project;
  const request = async (url, options) => {
    requests.push({ url, options });
    const body = JSON.parse(options.body);
    project ??= {
      id: projectId,
      status: "consultation",
      idempotencyKey: body.idempotencyKey,
    };
    return Response.json({ project }, { status: requests.length === 1 ? 201 : 200 });
  };

  const first = await api.createConsultationProject(service, offer, key, request);
  const replay = await api.createConsultationProject(service, offer, key, request);
  assert.equal(first.status, "created");
  assert.equal(replay.status, "created");
  assert.equal(first.projectId, projectId);
  assert.equal(replay.projectId, projectId);
  assert.equal(requests.length, 2);
  for (const { url, options } of requests) {
    assert.equal(url, "/api/projects");
    const body = JSON.parse(options.body);
    assert.equal(body.idempotencyKey, key);
    assert.equal(body.businessContext, null);
    assert.equal(body.offerType, "package");
  }
});

test("entry handles authentication failure and rejects invalid project responses", async () => {
  const unauthenticated = await api.createConsultationProject(
    service,
    offer,
    key,
    async () => new Response(null, { status: 401 }),
  );
  assert.equal(unauthenticated.status, "unauthenticated");

  const invalid = await api.createConsultationProject(
    service,
    offer,
    key,
    async () => Response.json({ project: { id: "not-a-uuid" } }),
  );
  assert.equal(invalid.status, "failed");
});
