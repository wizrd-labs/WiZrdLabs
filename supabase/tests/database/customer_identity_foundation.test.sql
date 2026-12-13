BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT no_plan();

CREATE TEMP TABLE identity_test_ids AS
SELECT
  gen_random_uuid() AS customer_a,
  gen_random_uuid() AS customer_b,
  gen_random_uuid() AS missing_name,
  gen_random_uuid() AS empty_name,
  gen_random_uuid() AS space_name,
  gen_random_uuid() AS tab_name,
  gen_random_uuid() AS newline_name,
  gen_random_uuid() AS carriage_return_name,
  gen_random_uuid() AS form_feed_name,
  gen_random_uuid() AS long_name;

INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data)
SELECT customer_a, 'authenticated', 'authenticated',
       'customer-a-' || customer_a::text || '@example.invalid',
       '{"display_name":"  Customer A  "}'::jsonb
FROM identity_test_ids
UNION ALL
SELECT customer_b, 'authenticated', 'authenticated',
       'customer-b-' || customer_b::text || '@example.invalid',
       '{"display_name":"Customer B"}'::jsonb
FROM identity_test_ids
UNION ALL
SELECT missing_name, 'authenticated', 'authenticated',
       'missing-name-' || missing_name::text || '@example.invalid',
       '{}'::jsonb
FROM identity_test_ids
UNION ALL
SELECT empty_name, 'authenticated', 'authenticated',
       'empty-name-' || empty_name::text || '@example.invalid',
       jsonb_build_object('display_name', '')
FROM identity_test_ids
UNION ALL
SELECT space_name, 'authenticated', 'authenticated',
       'space-name-' || space_name::text || '@example.invalid',
       jsonb_build_object('display_name', '   ')
FROM identity_test_ids
UNION ALL
SELECT tab_name, 'authenticated', 'authenticated',
       'tab-name-' || tab_name::text || '@example.invalid',
       jsonb_build_object('display_name', E'\t')
FROM identity_test_ids
UNION ALL
SELECT newline_name, 'authenticated', 'authenticated',
       'newline-name-' || newline_name::text || '@example.invalid',
       jsonb_build_object('display_name', E'\n')
FROM identity_test_ids
UNION ALL
SELECT carriage_return_name, 'authenticated', 'authenticated',
       'carriage-return-name-' || carriage_return_name::text || '@example.invalid',
       jsonb_build_object('display_name', E'\r')
FROM identity_test_ids
UNION ALL
SELECT form_feed_name, 'authenticated', 'authenticated',
       'form-feed-name-' || form_feed_name::text || '@example.invalid',
       jsonb_build_object('display_name', E'\f')
FROM identity_test_ids
UNION ALL
SELECT long_name, 'authenticated', 'authenticated',
       'long-name-' || long_name::text || '@example.invalid',
       jsonb_build_object('display_name', repeat('L', 100))
FROM identity_test_ids;

SELECT
  set_config('test.customer_a', customer_a::text, true),
  set_config('test.customer_b', customer_b::text, true),
  set_config('test.missing_name', missing_name::text, true),
  set_config('test.empty_name', empty_name::text, true),
  set_config('test.space_name', space_name::text, true),
  set_config('test.tab_name', tab_name::text, true),
  set_config('test.newline_name', newline_name::text, true),
  set_config('test.carriage_return_name', carriage_return_name::text, true),
  set_config('test.form_feed_name', form_feed_name::text, true),
  set_config('test.long_name', long_name::text, true)
FROM identity_test_ids;

SELECT ok(to_regclass('public.profiles') IS NOT NULL, 'profiles table exists');
SELECT is(
  (SELECT array_agg(column_name ORDER BY ordinal_position)::text
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles'),
  '{id,display_name,created_at}',
  'profiles contains only the required columns'
);
SELECT is(
  (SELECT data_type FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'id'),
  'uuid',
  'profile id is UUID'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_pkey'
      AND contype = 'p'
      AND array_length(conkey, 1) = 1
      AND (SELECT attname FROM pg_attribute
           WHERE attrelid = conrelid AND attnum = conkey[1]) = 'id'
  ),
  'profile id is the primary key'
);
SELECT is(
  (SELECT is_nullable FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'display_name'),
  'YES',
  'display_name is nullable'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_display_name_length_check'
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%char_length(display_name)%80%'
  ),
  'display_name has an 80-character limit'
);
SELECT is(
  (SELECT data_type FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'created_at'),
  'timestamp with time zone',
  'created_at is timestamptz'
);
SELECT ok(
  (SELECT is_nullable = 'NO' AND column_default LIKE 'now()%'
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'created_at'),
  'created_at is non-null with a now() default'
);
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint fk
    WHERE fk.conrelid = 'public.profiles'::regclass
      AND fk.confrelid = 'auth.users'::regclass
      AND fk.contype = 'f'
      AND fk.confdeltype = 'c'
      AND array_length(fk.conkey, 1) = 1
      AND array_length(fk.confkey, 1) = 1
      AND (SELECT attname FROM pg_attribute
           WHERE attrelid = fk.conrelid AND attnum = fk.conkey[1]) = 'id'
      AND (SELECT attname FROM pg_attribute
           WHERE attrelid = fk.confrelid AND attnum = fk.confkey[1]) = 'id'
  ),
  'profile id references auth.users(id) with ON DELETE CASCADE'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.profiles'::regclass),
  'row-level security is enabled'
);
SELECT is(
  (SELECT count(*)::integer FROM pg_policy
   WHERE polrelid = 'public.profiles'::regclass),
  2,
  'profiles has exactly two policies'
);
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'public.profiles'::regclass
      AND polpermissive
      AND polname NOT IN ('profiles_select_own', 'profiles_update_own')
  ),
  'profiles has no additional permissive policies'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'public.profiles'::regclass
      AND polname = 'profiles_select_own'
      AND polcmd = 'r'
      AND cardinality(polroles) = 1
      AND polroles[1] = 'authenticated'::regrole::oid
      AND pg_get_expr(polqual, polrelid) LIKE '%auth.uid()%id%'
  ),
  'SELECT policy is restricted to auth.uid() = id'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'public.profiles'::regclass
      AND polname = 'profiles_update_own'
      AND polcmd = 'w'
      AND cardinality(polroles) = 1
      AND polroles[1] = 'authenticated'::regrole::oid
      AND pg_get_expr(polqual, polrelid) LIKE '%auth.uid()%id%'
      AND pg_get_expr(polwithcheck, polrelid) LIKE '%auth.uid()%id%'
  ),
  'UPDATE policy enforces ownership in USING and WITH CHECK'
);
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    JOIN pg_language l ON l.oid = p.prolang
    JOIN pg_class c ON c.oid = 'public.profiles'::regclass
    WHERE n.nspname = 'private'
      AND p.proname = 'handle_new_user'
      AND p.prorettype = 'trigger'::regtype
      AND l.lanname = 'plpgsql'
      AND p.prosecdef
      AND p.proowner = c.relowner
      AND has_table_privilege(p.proowner, c.oid, 'INSERT')
      AND p.proconfig @> ARRAY['search_path=""']::text[]
  ),
  'trigger function is SECURITY DEFINER, has an empty search_path, and its owner can insert profiles'
);
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_proc p ON p.oid = t.tgfoid
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE t.tgrelid = 'auth.users'::regclass
      AND t.tgname = 'on_auth_user_created'
      AND NOT t.tgisinternal
      AND n.nspname = 'private'
      AND p.proname = 'handle_new_user'
      AND pg_get_triggerdef(t.oid) ILIKE '%AFTER INSERT%'
  ),
  'AFTER INSERT trigger calls private.handle_new_user()'
);

SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.customer_a')::uuid),
  'Customer A',
  'signup trims display_name metadata'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.missing_name')::uuid),
  NULL::text,
  'missing display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.empty_name')::uuid),
  NULL::text,
  'empty string display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.space_name')::uuid),
  NULL::text,
  'ordinary-space-only display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.tab_name')::uuid),
  NULL::text,
  'tab-only display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.newline_name')::uuid),
  NULL::text,
  'newline-only display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.carriage_return_name')::uuid),
  NULL::text,
  'carriage-return-only display_name metadata creates a null display_name'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.form_feed_name')::uuid),
  NULL::text,
  'form-feed-only display_name metadata creates a null display_name'
);
SELECT ok(
  (SELECT char_length(display_name) = 80 AND display_name = repeat('L', 80)
   FROM public.profiles
   WHERE id = current_setting('test.long_name')::uuid),
  'signup truncates display_name metadata to 80 characters'
);

CREATE SCHEMA identity_test_helpers;

CREATE TABLE identity_test_helpers.profile_conflict_probe (
  id uuid NOT NULL,
  raw_user_meta_data jsonb
);

CREATE TRIGGER profile_conflict_probe_after_insert
AFTER INSERT ON identity_test_helpers.profile_conflict_probe
FOR EACH ROW
EXECUTE FUNCTION private.handle_new_user();

INSERT INTO identity_test_helpers.profile_conflict_probe (id, raw_user_meta_data)
VALUES (
  current_setting('test.customer_a')::uuid,
  '{"display_name":"Must not replace existing profile"}'::jsonb
);

SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.customer_a')::uuid),
  'Customer A',
  'ON CONFLICT leaves the existing profile unchanged'
);

CREATE FUNCTION identity_test_helpers.reject_profile_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  RAISE EXCEPTION 'intentional test profile creation failure'
    USING ERRCODE = 'P0001';
END;
$function$;

CREATE TRIGGER fail_profile_creation
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION identity_test_helpers.reject_profile_insert();

SELECT set_config('test.failure_user_id', gen_random_uuid()::text, true);

SELECT throws_ok(
  format(
    $sql$INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data)
         VALUES (%L::uuid, 'authenticated', 'authenticated', %L, '{}'::jsonb)$sql$,
    current_setting('test.failure_user_id'),
    'profile-failure-' || current_setting('test.failure_user_id') || '@example.invalid'
  ),
  'P0001',
  'intentional test profile creation failure',
  'profile creation failure aborts signup'
);
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = current_setting('test.failure_user_id')::uuid
  ),
  'failed profile creation leaves no Auth user'
);

SELECT ok(NOT has_schema_privilege('anon', 'private', 'USAGE'),
          'private schema is not usable by anon');
SELECT ok(NOT has_schema_privilege('authenticated', 'private', 'USAGE'),
          'private schema is not usable by authenticated');
SELECT ok(NOT has_schema_privilege('service_role', 'private', 'USAGE'),
          'private schema is not usable by service_role');
SELECT ok(NOT has_function_privilege('anon', 'private.handle_new_user()', 'EXECUTE'),
          'anon cannot execute the trigger function');
SELECT ok(NOT has_function_privilege('authenticated', 'private.handle_new_user()', 'EXECUTE'),
          'authenticated cannot execute the trigger function');
SELECT ok(NOT has_function_privilege('service_role', 'private.handle_new_user()', 'EXECUTE'),
          'service_role cannot execute the trigger function');
SELECT ok(has_table_privilege('authenticated', 'public.profiles', 'SELECT'),
          'authenticated has table SELECT');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'INSERT'),
          'authenticated has no table INSERT');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'UPDATE'),
          'authenticated has no table-level UPDATE');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
          'authenticated has no table DELETE');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'TRUNCATE'),
          'authenticated has no table TRUNCATE');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'REFERENCES'),
          'authenticated has no table REFERENCES');
SELECT ok(NOT has_table_privilege('authenticated', 'public.profiles', 'TRIGGER'),
          'authenticated has no table TRIGGER');
SELECT ok(has_any_column_privilege('authenticated', 'public.profiles', 'SELECT'),
          'authenticated has column SELECT');
SELECT ok(NOT has_any_column_privilege('authenticated', 'public.profiles', 'INSERT'),
          'authenticated has no column INSERT');
SELECT ok(has_any_column_privilege('authenticated', 'public.profiles', 'UPDATE'),
          'authenticated has column UPDATE');
SELECT ok(NOT has_any_column_privilege('authenticated', 'public.profiles', 'REFERENCES'),
          'authenticated has no column REFERENCES');
SELECT ok(
  has_column_privilege('authenticated', 'public.profiles', 'id', 'SELECT')
  AND has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT')
  AND has_column_privilege('authenticated', 'public.profiles', 'created_at', 'SELECT'),
  'authenticated can SELECT all three profile columns'
);
SELECT ok(NOT has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE'),
          'authenticated cannot update profile id');
SELECT ok(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'),
          'authenticated can update display_name');
SELECT ok(NOT has_column_privilege('authenticated', 'public.profiles', 'created_at', 'UPDATE'),
          'authenticated cannot update created_at');

SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'SELECT'),
          'anon has no table SELECT');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'INSERT'),
          'anon has no table INSERT');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'UPDATE'),
          'anon has no table UPDATE');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'DELETE'),
          'anon has no table DELETE');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'TRUNCATE'),
          'anon has no table TRUNCATE');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'REFERENCES'),
          'anon has no table REFERENCES');
SELECT ok(NOT has_table_privilege('anon', 'public.profiles', 'TRIGGER'),
          'anon has no table TRIGGER');
SELECT ok(NOT has_any_column_privilege('anon', 'public.profiles', 'SELECT'),
          'anon has no column SELECT');
SELECT ok(NOT has_any_column_privilege('anon', 'public.profiles', 'INSERT'),
          'anon has no column INSERT');
SELECT ok(NOT has_any_column_privilege('anon', 'public.profiles', 'UPDATE'),
          'anon has no column UPDATE');
SELECT ok(NOT has_any_column_privilege('anon', 'public.profiles', 'REFERENCES'),
          'anon has no column REFERENCES');
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM (VALUES ('id'), ('display_name'), ('created_at')) AS cols(column_name)
    CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES')) AS privs(privilege)
    WHERE has_column_privilege('anon', 'public.profiles', cols.column_name, privs.privilege)
  ),
  'anon has no effective column privilege on any profile column'
);

SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'SELECT'),
          'service_role has no table SELECT');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'INSERT'),
          'service_role has no table INSERT');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'UPDATE'),
          'service_role has no table UPDATE');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'DELETE'),
          'service_role has no table DELETE');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'TRUNCATE'),
          'service_role has no table TRUNCATE');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'REFERENCES'),
          'service_role has no table REFERENCES');
SELECT ok(NOT has_table_privilege('service_role', 'public.profiles', 'TRIGGER'),
          'service_role has no table TRIGGER');
SELECT ok(NOT has_any_column_privilege('service_role', 'public.profiles', 'SELECT'),
          'service_role has no column SELECT');
SELECT ok(NOT has_any_column_privilege('service_role', 'public.profiles', 'INSERT'),
          'service_role has no column INSERT');
SELECT ok(NOT has_any_column_privilege('service_role', 'public.profiles', 'UPDATE'),
          'service_role has no column UPDATE');
SELECT ok(NOT has_any_column_privilege('service_role', 'public.profiles', 'REFERENCES'),
          'service_role has no column REFERENCES');
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM (VALUES ('id'), ('display_name'), ('created_at')) AS cols(column_name)
    CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES')) AS privs(privilege)
    WHERE has_column_privilege('service_role', 'public.profiles', cols.column_name, privs.privilege)
  ),
  'service_role has no effective column privilege on any profile column'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', current_setting('test.customer_a'), true);

SELECT is(
  (SELECT count(*)::integer FROM public.profiles),
  1,
  'customer A reads only their own profile'
);
SELECT is(
  (SELECT count(*)::integer FROM public.profiles
   WHERE id = current_setting('test.customer_b')::uuid),
  0,
  'customer A cannot read customer B profile'
);
SELECT is(
  (WITH updated AS (
     UPDATE public.profiles
     SET display_name = 'Updated Customer A'
     WHERE id = current_setting('test.customer_a')::uuid
     RETURNING id
   )
   SELECT count(*)::integer FROM updated),
  1,
  'customer A can update their own profile'
);
SELECT is(
  (WITH updated AS (
     UPDATE public.profiles
     SET display_name = 'Unauthorized change'
     WHERE id = current_setting('test.customer_b')::uuid
     RETURNING id
   )
   SELECT count(*)::integer FROM updated),
  0,
  'customer A cannot update customer B profile'
);
SELECT throws_ok(
  'UPDATE public.profiles SET display_name = repeat(''L'', 81) WHERE id = current_setting(''test.customer_a'')::uuid',
  '23514',
  NULL,
  'customer cannot set an 81-character display_name'
);
SELECT throws_ok(
  'INSERT INTO public.profiles (id, display_name) VALUES (current_setting(''test.customer_a'')::uuid, ''Direct insert'')',
  '42501',
  NULL,
  'customer cannot insert a profile directly'
);
SELECT throws_ok(
  'DELETE FROM public.profiles WHERE id = current_setting(''test.customer_a'')::uuid',
  '42501',
  NULL,
  'customer cannot delete a profile directly'
);
SELECT throws_ok(
  'UPDATE public.profiles SET id = gen_random_uuid() WHERE id = current_setting(''test.customer_a'')::uuid',
  '42501',
  NULL,
  'customer cannot update profile id'
);
SELECT throws_ok(
  'UPDATE public.profiles SET created_at = now() WHERE id = current_setting(''test.customer_a'')::uuid',
  '42501',
  NULL,
  'customer cannot update created_at'
);

RESET ROLE;

SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.customer_a')::uuid),
  'Updated Customer A',
  'customer A update is persisted'
);
SELECT is(
  (SELECT display_name FROM public.profiles
   WHERE id = current_setting('test.customer_b')::uuid),
  'Customer B',
  'customer B profile remains unchanged'
);

SET LOCAL ROLE anon;
SELECT throws_ok(
  'SELECT * FROM public.profiles',
  '42501',
  NULL,
  'anonymous users cannot read profiles'
);
SELECT throws_ok(
  'UPDATE public.profiles SET display_name = ''Anonymous change''',
  '42501',
  NULL,
  'anonymous users cannot update profiles'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
