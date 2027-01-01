import assert from "node:assert/strict";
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

function loadRoute({ user = { id: "verified-customer" }, projects = [], reviews = [] } = {}) {
  const calls = { projectFilters: [], reviewProjectIds: null };
  const customerClient = {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
    },
    from(table) {
      assert.equal(table, "projects");
      const filters = [];
      let query;
      query = {
        select() {
          return this;
        },
        eq(column, value) {
          filters.push([column, value]);
          return this;
        },
        order() {
          calls.projectFilters = filters;
          return this;
        },
        then(resolve, reject) {
          return Promise.resolve({ data: projects, error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  const serviceClient = {
    from(table) {
      assert.equal(table, "customer_reviews");
      return {
        select() {
          return this;
        },
        in(column, projectIds) {
          assert.equal(column, "project_id");
          calls.reviewProjectIds = projectIds;
          return Promise.resolve({ data: reviews, error: null });
        },
      };
    },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    Response,
    exports,
    require(name) {
      if (name === "@/lib/supabase/server") {
        return { createClient: async () => customerClient };
      }
      if (name === "@/lib/supabase/service-role") {
        return { createServiceRoleClient: () => serviceClient };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { get: exports.GET, calls };
}

test("eligible review projects require a verified customer", async () => {
  const { get } = loadRoute({ user: null });
  const response = await get();
  assert.equal(response.status, 401);
});

test("eligible review projects reject anonymous authentication sessions", async () => {
  const { get } = loadRoute({
    user: { id: "anonymous-customer", is_anonymous: true },
  });
  const response = await get();
  assert.equal(response.status, 401);
});

test("eligible review projects are customer-scoped and expose no moderation status", async () => {
  const projects = [
    {
      id: "project-one",
      customer_id: "verified-customer",
      status: "completed",
      service_name_snapshot: "Brand Design",
      offer_name_snapshot: "Identity Package",
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "project-two",
      customer_id: "verified-customer",
      status: "completed",
      service_name_snapshot: "Web Design",
      offer_name_snapshot: "Launch Package",
      created_at: "2026-01-02T00:00:00Z",
    },
  ];
  const { get, calls } = loadRoute({
    projects,
    reviews: [{ project_id: "project-two", status: "pending" }],
  });
  const response = await get();
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(calls.projectFilters, [
    ["customer_id", "verified-customer"],
    ["status", "completed"],
  ]);
  assert.deepEqual(Array.from(calls.reviewProjectIds), ["project-one", "project-two"]);
  assert.deepEqual(
    payload.projects.map(({ id, already_submitted }) => ({
      id,
      already_submitted,
    })),
    [
      { id: "project-one", already_submitted: false },
      { id: "project-two", already_submitted: true },
    ],
  );
  assert.equal("status" in payload.projects[1], false);
  assert.equal("customer_id" in payload.projects[1], false);
});
