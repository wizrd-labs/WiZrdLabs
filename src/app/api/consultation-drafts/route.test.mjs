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

const service = { id: "website-development", name: "Website Development" };
const offer = {
  id: "website-development-package-01",
  name: "Launch Website",
  kind: "package",
};

function loadRoute({ user = { id: "verified-user" }, rpcResult } = {}) {
  const calls = { auth: 0, rpc: null };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    Response,
    require(name) {
      if (name === "server-only") return {};
      if (name === "@/data/services") {
        return {
          catalogueVersion: "1",
          getService: (id) => (id === service.id ? service : undefined),
          getPackage: (_service, id) => (id === offer.id ? offer : undefined),
        };
      }
      if (name === "@/lib/catalogue-selection-snapshot") {
        return {
          createCatalogueSelectionSnapshot: (...args) => ({
            canonical: args[1].id,
            offer: args[2].id,
          }),
        };
      }
      if (name === "@/lib/supabase/server") {
        return {
          createClient: async () => ({
            auth: {
              getUser: async () => {
                calls.auth += 1;
                return { data: { user }, error: null };
              },
            },
          }),
        };
      }
      if (name === "@/lib/supabase/service-role") {
        return {
          createServiceRoleClient: () => ({
            rpc: async (...args) => {
              calls.rpc = args;
              return rpcResult ?? {
                data: [
                  {
                    id: "f3b2fb8d-1d2c-4a46-9e2e-6b53381703d6",
                    revision: 0,
                  },
                ],
                error: null,
              };
            },
          }),
        };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { post: exports.POST, calls };
}

function request(body) {
  return new Request("https://local.test/api/consultation-drafts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("draft creation derives customer identity and sends canonical selection to the RPC", async () => {
  const { post, calls } = loadRoute();
  const response = await post(
    request({
      customer_id: "untrusted-browser-id",
      serviceId: service.id,
      offerId: offer.id,
      offerType: "package",
    }),
  );
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.draft.id, "f3b2fb8d-1d2c-4a46-9e2e-6b53381703d6");
  assert.equal(calls.rpc[0], "server_create_or_resume_consultation_draft");
  assert.equal(calls.rpc[1].p_customer_id, "verified-user");
  assert.equal(calls.rpc[1].p_selection_snapshot.canonical, service.id);
  assert.equal(calls.rpc[1].p_start_new, false);
  assert.equal(calls.rpc[1].p_request_id, null);
});

test("draft creation is blocked without a verified customer", async () => {
  const { post, calls } = loadRoute({ user: null });
  const response = await post(
    request({
      serviceId: service.id,
      offerId: offer.id,
      offerType: "package",
    }),
  );

  assert.equal(response.status, 401);
  assert.equal(calls.rpc, null);
});

test("draft RPC failures do not return a success-shaped response", async () => {
  const { post } = loadRoute({
    rpcResult: { data: null, error: { code: "XX000" } },
  });
  const response = await post(
    request({
      serviceId: service.id,
      offerId: offer.id,
      offerType: "package",
    }),
  );

  assert.equal(response.status, 500);
  assert.equal((await response.json()).draft, undefined);
});
