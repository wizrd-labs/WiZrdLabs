import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(new URL("./require-admin.ts", import.meta.url), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;

function loadHelper({ user = null, authError = null, membership = null, membershipError = null } = {}) {
  const calls = { auth: 0, membership: 0, service: 0, filters: [] };
  const client = {
    auth: {
      getUser: async () => {
        calls.auth += 1;
        return { data: { user }, error: authError };
      },
    },
  };
  const service = {
    from(table) {
      assert.equal(table, "admin_memberships");
      calls.membership += 1;
      return {
        select(columns) {
          assert.equal(columns, "user_id, role, active");
          return this;
        },
        eq(column, value) {
          calls.filters.push([column, value]);
          return this;
        },
        maybeSingle: async () => ({ data: membership, error: membershipError }),
      };
    },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    Error,
    Response,
    exports,
    require(name) {
      if (name === "server-only") return {};
      if (name === "@/lib/supabase/server") {
        return { createClient: async () => client };
      }
      if (name === "@/lib/supabase/service-role") {
        return {
          createServiceRoleClient() {
            calls.service += 1;
            return service;
          },
        };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { ...exports, calls };
}

const ownerUser = { id: "owner-id", email: "owner@example.com", is_anonymous: false };

test("missing and anonymous sessions are denied before service-role access", async () => {
  const missing = loadHelper();
  await assert.rejects(missing.requireAdmin(), { status: 401 });
  assert.equal(missing.calls.service, 0);

  const anonymous = loadHelper({
    user: { ...ownerUser, is_anonymous: true },
  });
  await assert.rejects(anonymous.requireAdmin(), { status: 401 });
  assert.equal(anonymous.calls.service, 0);
});

test("authenticated non-owners and inactive owners are forbidden", async () => {
  const noMembership = loadHelper({ user: ownerUser });
  await assert.rejects(noMembership.requireAdmin(), { status: 403 });

  const inactive = loadHelper({
    user: ownerUser,
    membership: { user_id: ownerUser.id, role: "owner", active: false },
  });
  await assert.rejects(inactive.requireAdmin(), { status: 403 });
});

test("an active owner is accepted using the verified Auth UUID", async () => {
  const helper = loadHelper({
    user: ownerUser,
    membership: { user_id: ownerUser.id, role: "owner", active: true },
  });
  const result = await helper.requireAdmin();
  assert.equal(result.user.id, ownerUser.id);
  assert.equal(result.role, "owner");
  assert.deepEqual(helper.calls.filters, [["user_id", ownerUser.id]]);
  assert.equal(helper.calls.service, 1);
});

test("authorization never trusts editable user metadata or profile fields", () => {
  assert.doesNotMatch(source, /user_metadata|display_name/);
  assert.match(source, /\.eq\("user_id", data\.user\.id\)/);
});

test("Auth and membership lookup failures fail closed", async () => {
  const authFailure = loadHelper({ authError: new Error("expired") });
  await assert.rejects(authFailure.requireAdmin(), { status: 401 });
  assert.equal(authFailure.calls.service, 0);

  const lookupFailure = loadHelper({
    user: ownerUser,
    membershipError: new Error("database unavailable"),
  });
  await assert.rejects(lookupFailure.requireAdmin(), { status: 503 });
});
