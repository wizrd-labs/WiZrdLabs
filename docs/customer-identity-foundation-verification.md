# Customer identity foundation verification

## Scope and preflight

This database-only foundation adds one customer profile for each new Supabase
Auth user. It does not add authentication UI, customer/admin roles, business
data, or other application workflows.

The read-only preflight against project `llyimpckufbizjvcasuh` (`wizrd-labs's
Project`) confirmed that the existing migration
`20261212003900_revoke_rls_auto_enable_execute.sql` was recorded in remote
migration history. At that time:

- `public.profiles` did not exist.
- The `private` schema and `private.handle_new_user()` did not exist.
- No user-defined triggers were attached to `auth.users`.
- The repository contained only the approved RLS-remediation SQL migration.

The customer identity migration has not been applied locally or remotely.
Production was not used for tests.

## Schema

The migration creates `public.profiles` with exactly:

| Column | Definition |
| --- | --- |
| `id` | `uuid` primary key; references `auth.users(id)` with `ON DELETE CASCADE` |
| `display_name` | Nullable `text`, limited to 80 characters |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |

Email is not duplicated. Supabase Auth remains the source of truth for
authentication identity and email.

## Signup trigger

`private.handle_new_user()` is a `RETURNS trigger`, PL/pgSQL,
`SECURITY DEFINER` function with `SET search_path = ''`. Its application table
reference is schema-qualified. It inserts `NEW.id` and the trimmed,
80-character-limited `NEW.raw_user_meta_data ->> 'display_name'`. Trimming
handles spaces, tabs, line feeds, carriage returns and form feeds; missing,
empty and whitespace-only values become `NULL`. It uses
`ON CONFLICT (id) DO NOTHING`, returns `NEW`, and does not suppress exceptions.
Therefore a profile creation failure aborts the signup transaction.

The function and profiles table are created under the same migration execution
role. The test suite verifies that this owner has `INSERT` on the table. The
migration revokes function execution and private-schema access from `PUBLIC`,
`anon`, `authenticated`, and `service_role`. `private` is not listed among the
PostgREST API schemas in `supabase/config.jsonc`.

The `on_auth_user_created` trigger runs `AFTER INSERT` on `auth.users`.
Test-only helper triggers and functions are created inside the pgTAP
transaction and are removed by its final `ROLLBACK`.

## Table security

RLS is enabled on `public.profiles`. The migration revokes table-level
privileges and all column-level privileges on `id`, `display_name`, and
`created_at` from `PUBLIC`, `anon`, `authenticated`, and `service_role` before
granting access.

- `authenticated` receives table `SELECT`.
- `authenticated` receives column-only `UPDATE(display_name)`.
- `profiles_select_own` restricts reads with `USING (auth.uid() = id)`.
- `profiles_update_own` restricts both `USING` and `WITH CHECK` to
  `auth.uid() = id`.
- No client `INSERT` or `DELETE` access or policy is added.

The pgTAP assertions use PostgreSQL's effective privilege functions. They
check table privileges, `has_any_column_privilege`, and `has_column_privilege`
for all profile columns. These checks include privileges inherited through
role membership as well as `PUBLIC` privileges; they are stronger than
checking only the table's direct ACL entries.

## Code inspection and tests

### Code inspection

Static inspection confirms the migration has only the intended private
schema, profiles table, policies, trigger function, and `auth.users` trigger.
It contains no drop/recreate operations, application data changes, or changes
to the existing RLS-remediation migration.

### Tests prepared

`supabase/tests/database/customer_identity_foundation.test.sql` contains
transactional pgTAP coverage for:

- Required columns, primary key, foreign key with cascade, display-name
  constraint, timestamp default, and RLS.
- Exactly two ownership policies, both scoped only to `authenticated`, with
  no additional permissive policy.
- Trigger type, timing, function security settings, owner insert privilege,
  and client schema/function execution restrictions.
- Effective table privileges for `anon` and `service_role` across SELECT,
  INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, and TRIGGER.
- Effective column privileges for SELECT, INSERT, UPDATE, and REFERENCES on
  all three columns for `anon` and `service_role`; authenticated's permitted
  SELECT and `UPDATE(display_name)`; and denied writes to the other columns.
- Signup creation for two customers; missing, empty, spaces-only, tab-only,
  newline-only, carriage-return-only, form-feed-only, and overlength names.
- Own-profile reads/updates, cross-customer SELECT/UPDATE denial, direct
  INSERT/DELETE/id/created_at denial, an 81-character update failure, and
  anonymous read/update denial.
- `ON CONFLICT` preserving an existing profile and profile-creation failure
  aborting the corresponding Auth insert.

The suite starts with `BEGIN` and finishes with `ROLLBACK`. Its Auth fixtures,
temporary helper schema, helper table, functions, and triggers therefore do
not persist when the test file completes.

### Test execution results

- **Commands attempted:** `npx --yes supabase@latest test db` and
  `npx --yes supabase@latest db lint --local`. Both targeted the local database
  and failed to connect to `127.0.0.1:54322` (`ECONNREFUSED`); Docker is
  unavailable.
- **Tests actually executed:** none. No pgTAP assertions or migration SQL ran.
- **Prepared but not executed:** the complete pgTAP suite above.
- **SQL lint/runtime validation:** not completed. No migration or test SQL was
  run against the remote project; production must not be used as a substitute.

After Docker is available, run:

```powershell
npx --yes supabase@latest start
npx --yes supabase@latest db reset
npx --yes supabase@latest test db
```

`db reset` resets only the local development database and applies the local
migrations. Run it only when the local database contains no data that needs to
be preserved. `test db` then runs pgTAP against that local database.

## Supabase Dashboard configuration

No Dashboard settings were changed. The migration itself does not require an
Auth provider configuration change. Before implementing signup UI, confirm
the desired Auth providers, email-confirmation behavior, site URL, and allowed
redirect URLs in the Supabase Dashboard.
