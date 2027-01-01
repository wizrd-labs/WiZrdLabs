import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(new URL("./data-access.ts", import.meta.url), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;

function loadDataAccess({ tables = {}, user = null, requireAdminError = null } = {}) {
  const calls = {
    requireAdmin: 0,
    service: 0,
    audit: [],
    rpc: [],
    requestTime: [],
  };
  const service = {
    auth: {
      admin: {
        async listUsers() {
          return { data: { users: [], total: 0 }, error: null };
        },
        async getUserById(id) {
          return {
            data: { user: { id, email: `${id}@example.com` } },
            error: null,
          };
        },
      },
    },
    rpc(name, args) {
      calls.rpc.push({ name, args });
      return Promise.resolve(
        tables[name] ?? {
          data: [{
            usage_rows: [],
            total_count: tables.ai_usage?.count ?? 0,
          }],
          error: null,
        },
      );
    },
    from(table) {
      const state = { filters: [], result: tables[table] ?? { data: [], count: 0, error: null } };
      const query = {
        select() { return this; },
        eq(column, value) {
          state.filters.push([column, value]);
          return this;
        },
        in() { return this; },
        order() { return this; },
        range() { return this; },
        limit() { return this; },
        maybeSingle: async () => ({
          data: state.result.single ?? null,
          error: state.result.error ?? null,
        }),
        insert(row) {
          calls.audit.push(row);
          return Promise.resolve({ error: state.result.error ?? null });
        },
        then(resolve, reject) {
          let data = state.result.data ?? [];
          for (const [column, value] of state.filters) {
            data = data.filter((row) => row[column] === value);
          }
          const count = state.result.count ?? data.length;
          return Promise.resolve({
            data,
            count,
            error: state.result.error ?? null,
          }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    Error,
    exports,
    require(name) {
      if (name === "server-only") return {};
      if (name === "next/cache") {
        return {
          async io() {
            calls.requestTime.push("io");
          },
        };
      }
      if (name === "@/lib/admin/require-admin") {
        return {
          async requireAdmin() {
            calls.requireAdmin += 1;
            calls.requestTime.push("requireAdmin");
            if (requireAdminError) throw requireAdminError;
            return { user: user ?? { id: "verified-owner" }, role: "owner" };
          },
        };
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

test("pagination rejects invalid values and caps offsets", () => {
  const data = loadDataAccess();
  assert.equal(data.parseAdminPage(null), 1);
  assert.equal(data.parseAdminPage("-1"), 1);
  assert.equal(data.parseAdminPage("0"), 1);
  assert.equal(data.parseAdminPage("1.5"), 1);
  assert.equal(data.parseAdminPage("999999999999999999"), 1);
  assert.equal(data.parseAdminPage("10001"), 10_000);
  const firstRange = data.getAdminPageRange(0);
  assert.equal(firstRange.from, 0);
  assert.equal(firstRange.to, 24);
  const finalRange = data.getAdminPageRange(Number.MAX_SAFE_INTEGER);
  assert.equal(finalRange.from, 249_975);
  assert.equal(finalRange.to, 249_999);
});

test("project data identifies legacy consultation rows and uses verified access", async () => {
  const data = loadDataAccess({
    tables: {
      projects: {
        data: [{
          id: "legacy-project",
          customer_id: "customer-1",
          service_name_snapshot: "Branding",
          offer_name_snapshot: "Identity",
          status: "consultation",
          created_at: "2026-01-01T00:00:00Z",
          submitted_at: null,
        }],
        count: 1,
      },
      profiles: {
        data: [{ id: "customer-1", display_name: "Customer One" }],
      },
    },
  });
  const result = await data.getAdminProjects(1);
  assert.equal(data.calls.requireAdmin, 1);
  assert.equal(data.calls.service, 1);
  assert.deepEqual(data.calls.requestTime, ["io", "requireAdmin"]);
  assert.equal(result.rows[0].isLegacyConsultation, true);
  assert.equal(result.rows[0].status, "consultation");
  assert.equal(result.rows[0].customerName, "Customer One");
});

test("overview reports database counts without fabricating commercial metrics", async () => {
  const tables = {
    projects: { data: [], count: 0 },
    consultation_drafts: { data: [], count: 0 },
    customer_reviews: { data: [], count: 0 },
    ai_conversations: { data: [], count: 0 },
    ai_messages: { data: [], count: 0 },
    ai_usage: { data: [], count: 0 },
  };
  const data = loadDataAccess({ tables });
  const overview = await data.getAdminOverview();
  assert.equal(overview.customers, 0);
  assert.equal(overview.activeConsultations, 0);
  assert.equal(overview.aiConversations, 0);
  assert.equal(overview.aiMessages, 0);
  assert.equal(overview.aiUsageRecords, 0);
  assert.equal(JSON.stringify(overview.projectsByStatus), JSON.stringify({
    consultation: 0,
    submitted: 0,
    under_review: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
  }));
  assert.equal("revenue" in overview, false);
  assert.equal("invoices" in overview, false);
  assert.equal("payments" in overview, false);
});

test("AI transcript reads require admin and append only safe access metadata", async () => {
  const conversationId = "3a0c43f0-9077-4e31-b8bd-cabf84aa550a";
  const data = loadDataAccess({
    user: { id: "owner-uuid" },
    tables: {
      ai_conversations: {
        single: {
          id: conversationId,
          title: "Conversation title",
          updated_at: "2026-01-01T00:00:00Z",
        },
      },
      ai_messages: {
        data: [{
          id: "message-1",
          conversation_id: conversationId,
          role: "user",
          content: "private transcript",
        }],
        count: 1,
      },
    },
  });
  const result = await data.getAdminConversationPage(conversationId, 1);
  assert.equal(data.calls.requireAdmin, 1);
  assert.equal(result.messages[0].content, "private transcript");
  assert.equal(JSON.stringify(data.calls.audit), JSON.stringify([{
    actor_user_id: "owner-uuid",
    action: "view_transcript",
    resource_type: "ai_conversation",
    resource_id: conversationId,
    metadata: {},
  }]));

  const denied = loadDataAccess({ requireAdminError: new Error("forbidden") });
  await assert.rejects(denied.getAdminProjects(1));
  assert.equal(denied.calls.service, 0);
});

test("AI reads use explicit columns and the bounded safe usage RPC", async () => {
  const data = loadDataAccess();
  const result = await data.getAdminAI(3);
  assert.equal(result.usage.total, 0);
  assert.equal(JSON.stringify(data.calls.rpc), JSON.stringify([{
    name: "admin_ai_usage_page",
    args: { p_limit: 25, p_offset: 50 },
  }]));
  assert.doesNotMatch(source, /\.select\("\*"/);
  assert.match(source, /\.select\("id, title, updated_at"/);
  assert.match(
    source,
    /\.select\("id, conversation_id, role, content, created_at"/,
  );
  assert.match(source, /\.select\("id", \{ count: "exact", head: true \}\)/);
});

test("privileged data modules are marked server-only and client transcript code has no service import", () => {
  const transcriptClient = readFileSync(
    new URL("../../components/admin/ai-conversation-transcript.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /import "server-only"/);
  assert.doesNotMatch(transcriptClient, /service-role|SUPABASE_SECRET_KEY/);
});
