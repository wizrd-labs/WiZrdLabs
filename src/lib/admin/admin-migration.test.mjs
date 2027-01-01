import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  new URL("../../../supabase/migrations/20261224222627_admin_owner_security_foundation.sql", import.meta.url),
  "utf8",
);
const bootstrap = readFileSync(
  new URL("../../../docs/admin-owner-bootstrap.md", import.meta.url),
  "utf8",
);
const reviewMigration = readFileSync(
  new URL("../../../supabase/migrations/20261224214728_create_customer_reviews.sql", import.meta.url),
  "utf8",
);
const dataAccess = readFileSync(
  new URL("./data-access.ts", import.meta.url),
  "utf8",
);

function grantColumns(table) {
  const match = migration.match(
    new RegExp(
      `GRANT SELECT \\(([\\w\\s,]+)\\)\\s+ON TABLE public\\.${table}\\s+TO service_role;`,
      "i",
    ),
  );
  assert.ok(match, `Expected a column-scoped SELECT grant for ${table}.`);
  return match[1]
    .split(",")
    .map((column) => column.trim().toLowerCase())
    .sort();
}

test("membership has owner-only roles and no browser grants or policies", () => {
  assert.match(migration, /CREATE TABLE public\.admin_memberships/);
  assert.match(migration, /CHECK \(role = 'owner'\)/);
  assert.match(migration, /ALTER TABLE public\.admin_memberships ENABLE ROW LEVEL SECURITY/);
  assert.match(
    migration,
    /REVOKE ALL PRIVILEGES ON TABLE public\.admin_memberships\s+FROM PUBLIC, anon, authenticated, service_role;/,
  );
  assert.match(
    migration,
    /GRANT SELECT \(user_id, role, active\) ON TABLE public\.admin_memberships\s+TO service_role;/,
  );
  assert.doesNotMatch(migration, /CREATE POLICY[^;]*admin_memberships/i);
  assert.doesNotMatch(migration, /INSERT INTO public\.admin_memberships/i);
});

test("activity log is append-only and service-role writes are insert-only", () => {
  const activityTable = migration.match(
    /CREATE TABLE public\.admin_activity_log \(([\s\S]*?)\n\);/,
  )?.[1];
  assert.ok(activityTable);
  assert.match(activityTable, /actor_user_id uuid NOT NULL/);
  assert.doesNotMatch(activityTable, /actor_user_id[^,]*REFERENCES/i);
  assert.match(
    migration,
    /COMMENT ON COLUMN public\.admin_activity_log\.actor_user_id IS[\s\S]*?immutable[\s\S]*?no Auth foreign key/i,
  );
  assert.match(migration, /CREATE TABLE public\.admin_activity_log/);
  assert.match(migration, /metadata jsonb NOT NULL DEFAULT '\{\}'::jsonb/);
  assert.match(
    migration,
    /GRANT SELECT, INSERT ON TABLE public\.admin_activity_log TO service_role;/,
  );
  assert.match(
    migration,
    /REVOKE ALL PRIVILEGES ON TABLE public\.admin_activity_log\s+FROM PUBLIC, anon, authenticated, service_role;/,
  );
  assert.match(migration, /BEFORE UPDATE OR DELETE ON public\.admin_activity_log/);
  assert.match(migration, /Admin activity log is append-only/);
  assert.doesNotMatch(
    migration,
    /GRANT[^;]*(UPDATE|DELETE)[^;]*admin_activity_log/i,
  );
});

test("owner bootstrap is a manual placeholder operation with no seeded identity", () => {
  assert.match(bootstrap, /<OWNER_USER_ID>/);
  assert.match(bootstrap, /independently verified/);
  assert.doesNotMatch(migration, /INSERT INTO public\.admin_memberships/i);
});

test("server-only business reads receive scoped privileges, not browser access", () => {
  assert.match(migration, /GRANT SELECT \(id, display_name\)\s+ON TABLE public\.profiles TO service_role/);
  assert.match(migration, /GRANT SELECT \([\s\S]*?\)\s+ON TABLE public\.consultation_drafts TO service_role/);
  assert.doesNotMatch(
    migration,
    /GRANT (?:SELECT|ALL)[^;]*TO (?:anon|authenticated)/i,
  );
});

test("project and history grants cover the live admin query matrix only", () => {
  const projectSelects = [
    ...dataAccess.matchAll(
      /\.from\("projects"\)\s*\.select\(\s*"([^"]+)"/g,
    ),
  ].flatMap((match) => match[1].split(",").map((column) => column.trim()));
  const projectQueryColumns = new Set([
    ...projectSelects,
    "customer_id",
    "status",
    "created_at",
    "id",
  ]);
  const projectGrant = grantColumns("projects");
  for (const column of projectQueryColumns) {
    assert.ok(
      projectGrant.includes(column),
      `The service-role project grant is missing ${column}.`,
    );
  }
  assert.deepEqual(projectGrant, [
    "created_at",
    "customer_id",
    "id",
    "offer_name_snapshot",
    "service_name_snapshot",
    "status",
    "submitted_at",
  ]);
  assert.match(
    dataAccess,
    /\.from\("project_status_history"\)\s*\.select\("project_id, from_status, to_status, actor_type, changed_at"\)\s*\.eq\("project_id"[\s\S]*?\.order\("changed_at"/,
  );
  assert.deepEqual(grantColumns("project_status_history"), [
    "actor_type",
    "changed_at",
    "from_status",
    "project_id",
    "to_status",
  ]);
  assert.match(
    migration,
    /REVOKE SELECT \(idempotency_key, request_fingerprint\)[\s\S]*?FROM service_role;/,
  );
  assert.doesNotMatch(
    migration,
    /GRANT SELECT \([^)]*(?:business_context|selection_snapshot)/i,
  );
});

test("AI reads are column-scoped and usage returns only approved display fields", () => {
  assert.deepEqual(grantColumns("ai_conversations"), [
    "id",
    "title",
    "updated_at",
  ]);
  assert.deepEqual(grantColumns("ai_messages"), [
    "content",
    "conversation_id",
    "created_at",
    "id",
    "role",
  ]);
  assert.doesNotMatch(
    migration,
    /GRANT SELECT ON TABLE public\.ai_(?:conversations|messages|usage)\b/i,
  );
  assert.match(
    migration,
    /GRANT EXECUTE ON FUNCTION public\.admin_ai_usage_page\(integer, integer\)\s+TO service_role;/,
  );
  const usageFields = migration.match(
    /v_usage_columns text\[\] := ARRAY\[([\s\S]*?)\];/,
  )?.[1];
  assert.ok(usageFields);
  const expectedUsageFields = [
    "model",
    "status",
    "created_at",
    "updated_at",
    "latency_ms",
    "processing_time_ms",
    "input_tokens",
    "output_tokens",
    "total_tokens",
    "prompt_tokens",
    "completion_tokens",
  ];
  assert.deepEqual(
    [...usageFields.matchAll(/'([^']+)'/g)].map((match) => match[1]),
    expectedUsageFields,
  );
  const sourceUsageFields = dataAccess.match(
    /AI_USAGE_FIELD_ALLOWLIST = \[([\s\S]*?)\] as const/,
  )?.[1];
  assert.ok(sourceUsageFields);
  assert.deepEqual(
    [...sourceUsageFields.matchAll(/"([^"]+)"/g)].map((match) => match[1]),
    expectedUsageFields,
  );
  assert.doesNotMatch(usageFields, /actor_key/i);
});

test("the phase-one review UI adds no browser moderation path", () => {
  assert.doesNotMatch(migration, /GRANT[^;]*\bUPDATE\b[^;]*TO (?:anon|authenticated)/i);
  assert.doesNotMatch(migration, /GRANT[^;]*\bDELETE\b[^;]*TO (?:anon|authenticated)/i);
  assert.match(reviewMigration, /customer_reviews_approved_read/);
  assert.doesNotMatch(
    readFileSync(new URL("../../app/(admin)/admin/reviews/page.tsx", import.meta.url), "utf8"),
    /approveReview|rejectReview|onApprove|onReject|<(?:button|form)[^>]*(?:approve|reject)/i,
  );
});
