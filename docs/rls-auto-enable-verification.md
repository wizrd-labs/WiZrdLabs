# `rls_auto_enable` remediation verification

Run these checks only against a migrated local database or isolated test
database. Do not execute the migration or verification probes against the
remote Supabase project or a shared environment.

## Function privilege checks

After the migration, verify effective execute privileges:

```sql
SELECT has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE');
SELECT has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE');
SELECT has_function_privilege('service_role', 'public.rls_auto_enable()', 'EXECUTE');
SELECT has_function_privilege('postgres', 'public.rls_auto_enable()', 'EXECUTE');
```

Inspect the function ACL directly:

```sql
SELECT
  p.proname,
  pg_get_userbyid(p.proowner) AS owner,
  p.proacl AS function_acl
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'rls_auto_enable';
```

Expected function privilege results:

- `anon`: `false`
- `authenticated`: `false`
- `service_role`: `false`
- `postgres`: `true`

The `postgres` result assumes the normal Supabase/PostgreSQL superuser
privilege model.

The ACL should show no `EXECUTE` grant for `PUBLIC`, `anon`, `authenticated`,
or `service_role`. The exact ACL representation depends on existing defaults
and owners and should not be generalized into a manually constructed value.

## `ensure_rls` event-trigger catalog check

Verify the event trigger remains present and enabled without invoking
`rls_auto_enable` or the event-trigger function directly:

```sql
SELECT
  evtname,
  evtevent,
  evtenabled,
  pg_get_userbyid(evtowner) AS owner
FROM pg_event_trigger
WHERE evtname = 'ensure_rls';

SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments
FROM pg_event_trigger t
JOIN pg_proc p ON p.oid = t.evtfoid
WHERE t.evtname = 'ensure_rls';
```

Expected result:

- An event trigger named `ensure_rls` exists.
- Its event type is `ddl_command_end`.
- `evtenabled` is not disabled.
- It remains associated with its existing function; this check does not call
  the function directly.

## `ensure_rls` event-trigger probe

Run this transaction only in a disposable local or isolated test database:

```sql
BEGIN;

CREATE TABLE public.__rls_auto_enable_verification (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
);

SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = '__rls_auto_enable_verification';

ROLLBACK;
```

Expected result:

- The probe table has `relrowsecurity = true`.
- The `ensure_rls` event trigger remains active.
- `ROLLBACK` removes the probe table and leaves no test artifact.

Do not run this probe if the repository's active database is not a disposable
development database or local Supabase database.
