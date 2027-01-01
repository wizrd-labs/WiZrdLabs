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

function loadRoute({ denied = false } = {}) {
  const calls = { auth: 0, data: 0 };
  const deniedError = { status: 403, message: "Forbidden" };
  const exports = {};
  vm.runInNewContext(compiled, {
    Response,
    URL,
    exports,
    require(name) {
      if (name === "@/lib/admin/require-admin") {
        return {
          async requireAdmin() {
            calls.auth += 1;
            if (denied) throw deniedError;
          },
          adminAccessResponse(error) {
            return error === deniedError
              ? Response.json({ error: "Forbidden" }, { status: 403 })
              : null;
          },
        };
      }
      if (name === "@/lib/admin/data-access") {
        return {
          async getAdminConversationPage() {
            calls.data += 1;
            return {
              found: true,
              title: "Conversation",
              updatedAt: null,
              messages: [],
              page: 1,
              pageCount: 1,
              pageSize: 25,
              total: 0,
            };
          },
          parseAdminPage: () => 1,
        };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { ...exports, calls };
}

const context = {
  params: Promise.resolve({
    conversationId: "3a0c43f0-9077-4e31-b8bd-cabf84aa550a",
  }),
};

test("transcript API independently denies a non-admin before loading data", async () => {
  const route = loadRoute({ denied: true });
  const response = await route.GET(
    new Request("https://local.example/api/admin/ai/conversations/id"),
    context,
  );
  assert.equal(response.status, 403);
  assert.equal(route.calls.auth, 1);
  assert.equal(route.calls.data, 0);
});

test("transcript API rejects malformed IDs and returns no-store for authorized data", async () => {
  const route = loadRoute();
  const invalid = await route.GET(
    new Request("https://local.example/api/admin/ai/conversations/not-a-uuid"),
    { params: Promise.resolve({ conversationId: "not-a-uuid" }) },
  );
  assert.equal(invalid.status, 400);
  assert.equal(route.calls.data, 0);

  const response = await route.GET(
    new Request("https://local.example/api/admin/ai/conversations/id"),
    context,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(route.calls.auth, 2);
  assert.equal(route.calls.data, 1);
});
