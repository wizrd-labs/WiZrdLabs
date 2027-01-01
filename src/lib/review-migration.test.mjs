import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  new URL("../../supabase/migrations/20261224214728_create_customer_reviews.sql", import.meta.url),
  "utf8",
);

test("customer review schema requires an owned completed project and one review per project", () => {
  assert.match(migration, /project_id uuid NOT NULL REFERENCES public\.projects\(id\) ON DELETE CASCADE/i);
  assert.match(migration, /CONSTRAINT customer_reviews_project_id_key UNIQUE \(project_id\)/i);
  assert.match(migration, /p\.customer_id = NEW\.customer_id\s+AND p\.status = 'completed'/i);
});

test("customer review moderation starts pending and timestamps administrator decisions", () => {
  assert.match(migration, /status text NOT NULL DEFAULT 'pending'/i);
  assert.match(migration, /NEW\.status IS DISTINCT FROM 'pending' OR NEW\.moderated_at IS NOT NULL/i);
  assert.match(migration, /NEW\.moderated_at := pg_catalog\.clock_timestamp\(\)/i);
  assert.match(migration, /Only an administrator may moderate a pending review/i);
});

test("public database access is limited to approved review fields without writes", () => {
  assert.match(migration, /USING \(status = 'approved'\)/i);
  assert.match(migration, /REVOKE ALL PRIVILEGES ON TABLE public\.customer_reviews\s+FROM PUBLIC, anon, authenticated, service_role/i);
  assert.match(
    migration,
    /GRANT SELECT \(id, author_name, body, links, created_at\)\s+ON TABLE public\.customer_reviews\s+TO anon, authenticated/i,
  );
  assert.doesNotMatch(
    migration,
    /GRANT (?:INSERT|UPDATE|DELETE)[^;]*TO anon|GRANT (?:INSERT|UPDATE|DELETE)[^;]*TO authenticated/i,
  );
});

test("review photo storage is private, bounded, and restricted to supported MIME types", () => {
  assert.match(migration, /'customer-review-photos',\s+'customer-review-photos',\s+false,\s+5242880,\s+ARRAY\['image\/jpeg', 'image\/png', 'image\/webp'\]/i);
  assert.doesNotMatch(migration, /CREATE POLICY[^;]*storage\.objects/i);
});
