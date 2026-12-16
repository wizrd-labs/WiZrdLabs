import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  new URL(
    "../../supabase/migrations/20261216110000_add_atomic_project_context_save_function.sql",
    import.meta.url,
  ),
  "utf8",
);

test("atomic context migration defines a narrowly scoped authenticated function", () => {
  assert.match(
    migration,
    /CREATE FUNCTION public\.save_project_context\(\s*p_project_id uuid,\s*p_expected_revision integer,\s*p_context jsonb\s*\)/,
  );
  assert.match(migration, /SECURITY DEFINER/);
  assert.match(migration, /SET search_path = ''/);
  assert.match(
    migration,
    /authenticated_customer_id uuid := auth\.uid\(\)/,
  );
  assert.match(migration, /project\.customer_id = authenticated_customer_id/);
  assert.match(migration, /project\.status = 'consultation'/);
  assert.match(
    migration,
    /FROM PUBLIC, anon, service_role;\s*\s*GRANT EXECUTE[\s\S]*TO authenticated;/,
  );
  assert.doesNotMatch(migration, /GRANT\s+[^;]*ON TABLE public\.projects/i);
});

test("revision comparison and increment occur in one conditional UPDATE", () => {
  const updates = migration.match(/UPDATE public\.projects AS project/g) ?? [];
  assert.equal(updates.length, 1);
  const updateIndex = migration.indexOf(updates[0]);
  const returningIndex = migration.indexOf("RETURNING", updateIndex);
  const conditionalUpdate = migration.slice(updateIndex, returningIndex);
  assert.match(conditionalUpdate, /project\.id = p_project_id/);
  assert.match(
    conditionalUpdate,
    /project\.customer_id = authenticated_customer_id/,
  );
  assert.match(conditionalUpdate, /project\.status = 'consultation'/);
  assert.match(
    conditionalUpdate,
    /END = p_expected_revision/,
  );
  assert.match(migration, /'revision', p_expected_revision \+ 1/);
  assert.match(migration, /'savedAt', pg_catalog\.clock_timestamp\(\)/);
  assert.match(migration, /SET business_context = next_context/);
});

test("SQL contract distinguishes saved, stale, and inaccessible outcomes", () => {
  assert.match(migration, /'saved'::text/);
  assert.match(migration, /'conflict'::text/);
  assert.match(migration, /'inaccessible'::text/);
  assert.match(migration, /IF current_status <> 'consultation'/);
});