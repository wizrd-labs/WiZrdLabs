import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const routeDirectory = dirname(fileURLToPath(import.meta.url));
const routeSource = readFileSync(join(routeDirectory, "route.ts"), "utf8");
const contextSource = readFileSync(
  join(
    routeDirectory,
    "..",
    "..",
    "..",
    "..",
    "..",
    "lib",
    "project-context.ts",
  ),
  "utf8",
);
const compilerOptions = {
  module: typescript.ModuleKind.CommonJS,
  target: typescript.ScriptTarget.ES2022,
};
const compiledRoute = typescript.transpileModule(routeSource, {
  compilerOptions,
}).outputText;
const compiledContext = typescript.transpileModule(contextSource, {
  compilerOptions,
}).outputText;

const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const customerId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const bodyDraft = {
  answers: { objective: "Launch a portal" },
  notes: ["Customer-authored note"],
  briefEdits: { "project-overview": "A customer portal" },
  acceptedAt: null,
};

function createHarness({
  ownerId = customerId,
  status = "consultation",
  authenticated = true,
} = {}) {
  const project = {
    id: projectId,
    customer_id: ownerId,
    business_context: null,
    status,
    updated_at: "2026-12-16T08:00:00.000Z",
    selection_snapshot: { offer: { price: { amount: 100 } } },
    idempotency_key: "11111111-1111-4111-8111-111111111111",
    request_fingerprint: "f".repeat(64),
  };
  let clientReads = 0;

  const customerClient = {
    auth: {
      async getUser() {
        return {
          data: { user: authenticated ? { id: customerId } : null },
          error: null,
        };
      },
    },
    async rpc(name, args) {
      assert.equal(name, "save_project_context");
      assert.equal(args.p_project_id, projectId);

      if (!authenticated || project.customer_id !== customerId) {
        return {
          data: [{
            outcome: "inaccessible",
            saved_project_id: null,
            saved_context: null,
            saved_updated_at: null,
          }],
          error: null,
        };
      }
      if (project.status !== "consultation") {
        return {
          data: [{
            outcome: "conflict",
            saved_project_id: null,
            saved_context: null,
            saved_updated_at: null,
          }],
          error: null,
        };
      }
      const currentRevision =
        typeof project.business_context?.revision === "number"
          ? project.business_context.revision
          : 0;
      if (args.p_expected_revision !== currentRevision) {
        return {
          data: [{
            outcome: "conflict",
            saved_project_id: null,
            saved_context: null,
            saved_updated_at: null,
          }],
          error: null,
        };
      }

      project.business_context = {
        ...args.p_context,
        version: 1,
        revision: currentRevision + 1,
        savedAt: "2026-12-16T08:01:00.000Z",
      };
      project.updated_at = "2026-12-16T08:01:00.000Z";
      return {
        data: [{
          outcome: "saved",
          saved_project_id: project.id,
          saved_context: project.business_context,
          saved_updated_at: project.updated_at,
        }],
        error: null,
      };
    },
    from() {
      return {
        select() {
          const filters = {};
          const query = {
            eq(column, value) {
              filters[column] = value;
              return query;
            },
            async maybeSingle() {
              clientReads += 1;
              if (
                filters.id !== projectId ||
                project.customer_id !== customerId
              ) {
                return { data: null, error: null };
              }
              return { data: { ...project }, error: null };
            },
          };
          return query;
        },
      };
    },
  };

  const contextExports = {};
  vm.runInNewContext(compiledContext, {
    exports: contextExports,
    require() {
      return {};
    },
  });
  const routeExports = {};
  vm.runInNewContext(compiledRoute, {
    exports: routeExports,
    Buffer,
    Response,
    TextDecoder,
    require(name) {
      if (name === "@/lib/supabase/server") {
        return { createClient: async () => customerClient };
      }
      if (name === "@/lib/project-context") {
        return contextExports;
      }
      return {};
    },
  });

  return {
    route: routeExports,
    project,
    get clientReads() {
      return clientReads;
    },
  };
}

async function patch(
  harness,
  id = projectId,
  body = { expectedRevision: 0, context: bodyDraft },
) {
  return harness.route.PATCH(
    new Request("http://localhost/api/projects", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ projectId: id }) },
  );
}

test("authenticated owner saves context through the RPC without changing protected fields", async () => {
  const harness = createHarness();
  const response = await patch(harness);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.context.version, 1);
  assert.equal(body.context.revision, 1);
  assert.equal(body.updatedAt, "2026-12-16T08:01:00.000Z");
  assert.equal(harness.project.status, "consultation");
  assert.equal(harness.project.customer_id, customerId);
  assert.deepEqual(harness.project.selection_snapshot, {
    offer: { price: { amount: 100 } },
  });
  assert.equal(
    harness.project.idempotency_key,
    "11111111-1111-4111-8111-111111111111",
  );
  assert.equal(harness.project.request_fingerprint, "f".repeat(64));
  assert.equal(harness.clientReads, 0);
});

test("invalid UUIDs and unsupported request fields are rejected before RPC", async () => {
  const harness = createHarness();
  const invalidIdResponse = await patch(harness, "not-a-uuid");
  assert.equal(invalidIdResponse.status, 400);

  const malformedResponse = await patch(harness, projectId, {
    expectedRevision: 0,
    context: bodyDraft,
    status: "submitted",
    selection_snapshot: {},
  });
  assert.equal(malformedResponse.status, 400);
});

test("another customer's project is inaccessible", async () => {
  const harness = createHarness({
    ownerId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  });
  const response = await patch(harness);
  assert.equal(response.status, 404);
});

test("unauthenticated requests cannot save", async () => {
  const harness = createHarness({ authenticated: false });
  const response = await patch(harness);
  assert.equal(response.status, 401);
});

test("non-consultation projects cannot be updated", async () => {
  const harness = createHarness({ status: "submitted" });
  const response = await patch(harness);
  assert.equal(response.status, 409);
  assert.equal(harness.project.status, "submitted");
});

test("two simultaneous requests with one revision produce a conflict response", async () => {
  const harness = createHarness();
  const [first, second] = await Promise.all([
    patch(harness),
    patch(harness, projectId, {
      expectedRevision: 0,
      context: {
        ...bodyDraft,
        answers: { objective: "Concurrent edit" },
      },
    }),
  ]);
  assert.deepEqual([first.status, second.status].sort(), [200, 409]);
  assert.equal(harness.project.business_context.revision, 1);
});

test("a stale revision returns conflict without replacing the saved context", async () => {
  const harness = createHarness();
  assert.equal((await patch(harness)).status, 200);
  const stale = await patch(harness, projectId, {
    expectedRevision: 0,
    context: {
      ...bodyDraft,
      answers: { objective: "Stale edit" },
    },
  });
  assert.equal(stale.status, 409);
  assert.equal(
    harness.project.business_context.answers.objective,
    bodyDraft.answers.objective,
  );
  assert.equal(harness.project.business_context.revision, 1);
});

test("retry after a committed but unconfirmed save confirms the same stored context", async () => {
  const harness = createHarness();
  const first = await patch(harness);
  const replay = await patch(harness);
  assert.equal(first.status, 200);
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).context.revision, 1);
  assert.equal(harness.project.business_context.revision, 1);
});

test("malformed and oversized contexts are rejected", async () => {
  const malformed = await patch(createHarness(), projectId, {
    expectedRevision: 0,
    context: { ...bodyDraft, answers: { objective: 4 } },
  });
  assert.equal(malformed.status, 400);

  const oversized = await patch(createHarness(), projectId, {
    expectedRevision: 0,
    context: {
      answers: {},
      notes: ["x".repeat(4000), "x".repeat(4000), "x".repeat(4000), "x".repeat(4000), "x".repeat(4000)],
      briefEdits: {},
      acceptedAt: null,
    },
  });
  assert.equal(oversized.status, 413);
});

test("GET continues to restore the owner-scoped context through RLS", async () => {
  const harness = createHarness();
  await patch(harness);
  const response = await harness.route.GET(
    new Request("http://localhost/api/projects/context"),
    { params: Promise.resolve({ projectId }) },
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.context.answers.objective, "Launch a portal");
  assert.equal(body.context.notes[0], "Customer-authored note");
  assert.equal(body.context.revision, 1);
});
