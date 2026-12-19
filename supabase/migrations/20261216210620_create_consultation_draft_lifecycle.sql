BEGIN;

DO $preflight$
DECLARE
  v_projects oid := pg_catalog.to_regclass('public.projects');
  v_history oid := pg_catalog.to_regclass('public.project_status_history');
  v_trigger_function oid;
  v_trigger_count integer;
  v_constraint text;
  v_expected text;
  v_count integer;
BEGIN
  IF v_projects IS NULL OR v_history IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: required project tables are missing';
  END IF;

  v_trigger_function :=
    pg_catalog.to_regprocedure('private.record_initial_project_status()');

  IF v_trigger_function IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: private.record_initial_project_status() is missing';
  END IF;

  SELECT count(*) INTO v_trigger_count
  FROM pg_catalog.pg_trigger t
  WHERE t.tgrelid = v_projects
    AND t.tgfoid = v_trigger_function
    AND NOT t.tgisinternal;

  IF v_trigger_count <> 1 OR NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger t
    WHERE t.tgrelid = v_projects
      AND t.tgfoid = v_trigger_function
      AND NOT t.tgisinternal
      AND t.tgenabled IN ('O', 'A')
      AND t.tgtype = 5
      AND t.tgqual IS NULL
  ) THEN
    RAISE EXCEPTION 'Preflight failed: expected one enabled, unconditional AFTER INSERT FOR EACH ROW project-status trigger';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_proc p
    WHERE p.oid = v_trigger_function
      AND p.prosecdef
      AND p.proowner = 'postgres'::pg_catalog.regrole
      AND p.proconfig @> ARRAY['search_path=""""']::text[]
  ) THEN
    RAISE EXCEPTION 'Preflight failed: existing status trigger function is not postgres-owned SECURITY DEFINER with an empty search_path';
  END IF;

  SELECT count(*) INTO v_count
  FROM (
    VALUES
      ('public.projects'::pg_catalog.regclass, 'id', 'uuid'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'customer_id', 'uuid'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'service_key', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'offer_key', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'offer_type', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'service_name_snapshot', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'offer_name_snapshot', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'catalogue_version', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'selection_snapshot', 'jsonb'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'business_context', 'jsonb'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'status', 'text'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'submitted_at', 'timestamp with time zone'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'idempotency_key', 'uuid'::pg_catalog.regtype),
      ('public.projects'::pg_catalog.regclass, 'request_fingerprint', 'text'::pg_catalog.regtype),
      ('public.project_status_history'::pg_catalog.regclass, 'project_id', 'uuid'::pg_catalog.regtype),
      ('public.project_status_history'::pg_catalog.regclass, 'from_status', 'text'::pg_catalog.regtype),
      ('public.project_status_history'::pg_catalog.regclass, 'to_status', 'text'::pg_catalog.regtype),
      ('public.project_status_history'::pg_catalog.regclass, 'actor_user_id', 'uuid'::pg_catalog.regtype),
      ('public.project_status_history'::pg_catalog.regclass, 'actor_type', 'text'::pg_catalog.regtype)
  ) AS required(relid, column_name, type_oid)
  WHERE EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = required.relid
      AND a.attname = required.column_name
      AND a.atttypid = required.type_oid
      AND a.attnum > 0
      AND NOT a.attisdropped
  );

  IF v_count <> 19 THEN
    RAISE EXCEPTION 'Preflight failed: required project/history columns or types differ from the reviewed contract';
  END IF;

  SELECT pg_catalog.regexp_replace(
    pg_catalog.lower(pg_catalog.pg_get_constraintdef(c.oid)),
    '[[:space:]()]', '', 'g'
  )
  INTO v_constraint
  FROM pg_catalog.pg_constraint c
  WHERE c.conrelid = v_projects
    AND c.conname = 'projects_status_check'
    AND c.contype = 'c'
    AND c.convalidated;

  v_expected := 'checkstatus=anyarray[''consultation''::text,''submitted''::text,''under_review''::text,''active''::text,''completed''::text,''cancelled''::text]';
  IF v_constraint IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'Preflight failed: projects_status_check does not match the expected complete status set';
  END IF;

  SELECT pg_catalog.regexp_replace(
    pg_catalog.lower(pg_catalog.pg_get_constraintdef(c.oid)),
    '[[:space:]()]', '', 'g'
  )
  INTO v_constraint
  FROM pg_catalog.pg_constraint c
  WHERE c.conrelid = v_projects
    AND c.conname = 'projects_status_submitted_at_check'
    AND c.contype = 'c'
    AND c.convalidated;

  v_expected := 'checkstatus=''consultation''::textandsubmitted_atisnullorstatus=anyarray[''submitted''::text,''under_review''::text,''active''::text,''completed''::text]andsubmitted_atisnotnullorstatus=''cancelled''::text';
  IF v_constraint IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'Preflight failed: projects_status_submitted_at_check does not match the expected submitted_at contract';
  END IF;

  SELECT pg_catalog.regexp_replace(
    pg_catalog.lower(pg_catalog.pg_get_constraintdef(c.oid)),
    '[[:space:]()]', '', 'g'
  )
  INTO v_constraint
  FROM pg_catalog.pg_constraint c
  WHERE c.conrelid = v_history
    AND c.conname = 'project_status_history_to_status_check'
    AND c.contype = 'c'
    AND c.convalidated;

  v_expected := 'checkto_status=anyarray[''consultation''::text,''submitted''::text,''under_review''::text,''active''::text,''completed''::text,''cancelled''::text]';
  IF v_constraint IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'Preflight failed: project_status_history_to_status_check does not permit the exact expected status set';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = v_history
      AND a.attname = 'from_status'
      AND a.attnum > 0
      AND NOT a.attisdropped
      AND NOT a.attnotnull
  ) THEN
    RAISE EXCEPTION 'Preflight failed: project_status_history.from_status must be nullable for initial events';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint c
    JOIN pg_catalog.pg_attribute child_col
      ON child_col.attrelid = c.conrelid
     AND child_col.attname = 'project_id'
    JOIN pg_catalog.pg_attribute parent_col
      ON parent_col.attrelid = c.confrelid
     AND parent_col.attname = 'id'
    WHERE c.conrelid = v_history
      AND c.confrelid = v_projects
      AND c.contype = 'f'
      AND c.convalidated
      AND c.conkey = ARRAY[child_col.attnum]::smallint[]
      AND c.confkey = ARRAY[parent_col.attnum]::smallint[]
  ) THEN
    RAISE EXCEPTION 'Preflight failed: exact validated project_status_history.project_id -> projects.id foreign key is missing';
  END IF;

  IF pg_catalog.to_regprocedure('extensions.digest(bytea,text)') IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: extensions.digest(bytea,text) is missing';
  END IF;

  IF pg_catalog.to_regclass('public.consultation_drafts') IS NOT NULL
     OR EXISTS (
       SELECT 1 FROM pg_catalog.pg_attribute a
       WHERE a.attrelid = v_projects
         AND a.attname IN ('source_draft_id', 'business_context_schema_version')
         AND a.attnum > 0 AND NOT a.attisdropped
     )
  THEN
    RAISE EXCEPTION 'Preflight failed: draft lifecycle objects already exist; reconcile before retrying';
  END IF;

  IF pg_catalog.to_regprocedure('public.save_project_context(uuid,integer,jsonb)') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.server_create_or_resume_consultation_draft(uuid,text,text,text,text,text,text,jsonb,boolean,uuid)') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.save_consultation_draft(uuid,bigint,integer,jsonb)') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.submit_consultation_draft(uuid,bigint,boolean)') IS NOT NULL
  THEN
    RAISE EXCEPTION 'Preflight failed: a conflicting project-context or consultation-draft function already exists';
  END IF;
END;
$preflight$;

ALTER TABLE public.projects
  ADD COLUMN source_draft_id uuid,
  ADD COLUMN business_context_schema_version integer,
  ADD CONSTRAINT projects_business_context_schema_version_check
    CHECK (business_context_schema_version IS NULL OR business_context_schema_version = 1),
  ADD CONSTRAINT projects_source_draft_id_key UNIQUE (source_draft_id),
  ADD CONSTRAINT projects_source_draft_submitted_check
    CHECK (source_draft_id IS NULL OR submitted_at IS NOT NULL);

CREATE TABLE public.consultation_drafts (
  id uuid NOT NULL DEFAULT pg_catalog.gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  service_key text NOT NULL,
  offer_key text NOT NULL,
  offer_type text NOT NULL,
  service_name_snapshot text NOT NULL,
  offer_name_snapshot text NOT NULL,
  catalogue_version text NOT NULL,
  selection_snapshot jsonb NOT NULL,

  business_context jsonb,
  business_context_schema_version integer NOT NULL DEFAULT 1,
  revision bigint NOT NULL DEFAULT 0,
  saved_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  state text NOT NULL DEFAULT 'active',
  abandoned_at timestamptz,

  start_request_id uuid,
  start_request_fingerprint text,

  approved_at timestamptz,
  approved_by uuid,
  approved_revision bigint,

  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT consultation_drafts_pkey PRIMARY KEY (id),
  CONSTRAINT consultation_drafts_offer_type_check
    CHECK (offer_type IN ('package', 'standalone')),
  CONSTRAINT consultation_drafts_revision_check CHECK (revision >= 0),
  CONSTRAINT consultation_drafts_schema_version_check
    CHECK (business_context_schema_version = 1),
  CONSTRAINT consultation_drafts_state_check
    CHECK (state IN ('active', 'abandoned', 'converted')),
  CONSTRAINT consultation_drafts_context_valid_check
    CHECK (
      business_context IS NULL
      OR (
        pg_catalog.jsonb_typeof(business_context) = 'object'
        AND pg_catalog.octet_length(business_context::text) <= 16384
      ) IS TRUE
    ),
  CONSTRAINT consultation_drafts_selection_snapshot_valid_check
    CHECK (
      (
        pg_catalog.jsonb_typeof(selection_snapshot) = 'object'
        AND pg_catalog.octet_length(selection_snapshot::text) <= 65536
        AND pg_catalog.jsonb_typeof(selection_snapshot -> 'service') = 'object'
        AND pg_catalog.jsonb_typeof(selection_snapshot -> 'offer') = 'object'
        AND pg_catalog.jsonb_typeof(selection_snapshot -> 'catalogueVersion') = 'string'
        AND selection_snapshot ->> 'catalogueVersion' = catalogue_version
        AND pg_catalog.jsonb_typeof(selection_snapshot #> '{service,id}') = 'string'
        AND selection_snapshot #>> '{service,id}' = service_key
        AND pg_catalog.jsonb_typeof(selection_snapshot #> '{service,name}') = 'string'
        AND selection_snapshot #>> '{service,name}' = service_name_snapshot
        AND pg_catalog.jsonb_typeof(selection_snapshot #> '{offer,id}') = 'string'
        AND selection_snapshot #>> '{offer,id}' = offer_key
        AND pg_catalog.jsonb_typeof(selection_snapshot #> '{offer,type}') = 'string'
        AND selection_snapshot #>> '{offer,type}' = offer_type
        AND pg_catalog.jsonb_typeof(selection_snapshot #> '{offer,name}') = 'string'
        AND selection_snapshot #>> '{offer,name}' = offer_name_snapshot
        AND (selection_snapshot -> 'service') ? 'commercialTerms'
        AND (selection_snapshot -> 'offer') ? 'price'
      ) IS TRUE
    ),
  CONSTRAINT consultation_drafts_start_request_pair_check
    CHECK ((start_request_id IS NULL) = (start_request_fingerprint IS NULL)),
  CONSTRAINT consultation_drafts_start_request_fingerprint_check
    CHECK (start_request_fingerprint IS NULL OR start_request_fingerprint ~ '^[0-9a-f]{64}$'),
  CONSTRAINT consultation_drafts_approval_state_check
    CHECK (
      (
        state = 'active'
        AND abandoned_at IS NULL
        AND approved_at IS NULL
        AND approved_by IS NULL
        AND approved_revision IS NULL
      )
      OR
      (
        state = 'abandoned'
        AND abandoned_at IS NOT NULL
        AND approved_at IS NULL
        AND approved_by IS NULL
        AND approved_revision IS NULL
      )
      OR
      (
        state = 'converted'
        AND abandoned_at IS NULL
        AND approved_at IS NOT NULL
        AND approved_by = customer_id
        AND approved_revision = revision
      )
    )
);

CREATE UNIQUE INDEX consultation_drafts_active_selection_idx
  ON public.consultation_drafts (customer_id, service_key, offer_key, offer_type)
  WHERE state = 'active';

CREATE UNIQUE INDEX consultation_drafts_start_request_id_idx
  ON public.consultation_drafts (customer_id, start_request_id)
  WHERE start_request_id IS NOT NULL;

CREATE INDEX consultation_drafts_customer_updated_at_idx
  ON public.consultation_drafts (customer_id, updated_at DESC);

ALTER TABLE public.projects
  ADD CONSTRAINT projects_source_draft_id_fkey
  FOREIGN KEY (source_draft_id)
  REFERENCES public.consultation_drafts(id)
  ON DELETE RESTRICT;

ALTER TABLE public.consultation_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY consultation_drafts_select_own
  ON public.consultation_drafts
  FOR SELECT
  TO authenticated
  USING (customer_id = (SELECT auth.uid()));

REVOKE ALL PRIVILEGES ON TABLE public.consultation_drafts
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id, customer_id, service_key, offer_key, offer_type,
  service_name_snapshot, offer_name_snapshot, catalogue_version,
  selection_snapshot, business_context, business_context_schema_version,
  revision, saved_at, state, abandoned_at, approved_at, approved_revision,
  created_at, updated_at
)
ON TABLE public.consultation_drafts TO authenticated;

CREATE FUNCTION private.is_valid_consultation_context_v1(p_context jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
BEGIN
  IF p_context IS NULL
     OR pg_catalog.jsonb_typeof(p_context) <> 'object'
     OR pg_catalog.octet_length(p_context::text) > 16384
     OR NOT (p_context ?& ARRAY['answers', 'notes', 'briefEdits', 'acceptedAt'])
     OR pg_catalog.jsonb_typeof(p_context -> 'answers') <> 'object'
     OR pg_catalog.jsonb_typeof(p_context -> 'notes') <> 'array'
     OR pg_catalog.jsonb_typeof(p_context -> 'briefEdits') <> 'object'
     OR pg_catalog.jsonb_typeof(p_context -> 'acceptedAt') NOT IN ('null', 'string')
  THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_each(p_context -> 'answers') AS e(key, value)
    WHERE pg_catalog.jsonb_typeof(e.value) <> 'string'
  ) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_array_elements(p_context -> 'notes') AS e(value)
    WHERE pg_catalog.jsonb_typeof(e.value) <> 'string'
  ) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_each(p_context -> 'briefEdits') AS e(key, value)
    WHERE pg_catalog.jsonb_typeof(e.value) <> 'string'
  ) THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$function$;

CREATE FUNCTION private.has_meaningful_consultation_content_v1(p_context jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $function$
  SELECT
    EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_each(p_context -> 'answers') AS e(key, value)
      WHERE pg_catalog.btrim(e.value #>> '{}') <> ''
    )
    OR EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_array_elements(p_context -> 'notes') AS e(value)
      WHERE pg_catalog.btrim(e.value #>> '{}') <> ''
    )
    OR EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_each(p_context -> 'briefEdits') AS e(key, value)
      WHERE pg_catalog.btrim(e.value #>> '{}') <> ''
    );
$function$;

ALTER FUNCTION private.is_valid_consultation_context_v1(jsonb) OWNER TO postgres;
ALTER FUNCTION private.has_meaningful_consultation_content_v1(jsonb) OWNER TO postgres;

REVOKE ALL PRIVILEGES ON FUNCTION private.is_valid_consultation_context_v1(jsonb)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION private.has_meaningful_consultation_content_v1(jsonb)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.server_create_or_resume_consultation_draft(
  p_customer_id uuid,
  p_service_key text,
  p_offer_key text,
  p_offer_type text,
  p_service_name_snapshot text,
  p_offer_name_snapshot text,
  p_catalogue_version text,
  p_selection_snapshot jsonb,
  p_start_new boolean DEFAULT false,
  p_request_id uuid DEFAULT NULL
)
RETURNS TABLE (
  draft_id uuid,
  customer_id uuid,
  service_key text,
  offer_key text,
  offer_type text,
  service_name_snapshot text,
  offer_name_snapshot text,
  catalogue_version text,
  selection_snapshot jsonb,
  business_context jsonb,
  business_context_schema_version integer,
  revision bigint,
  saved_at timestamptz,
  state text,
  created_at timestamptz,
  updated_at timestamptz,
  approved_at timestamptz,
  approved_revision bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_existing public.consultation_drafts%ROWTYPE;
  v_active public.consultation_drafts%ROWTYPE;
  v_new_id uuid;
  v_request_fingerprint text;
BEGIN
  IF p_customer_id IS NULL
     OR p_service_key IS NULL OR pg_catalog.btrim(p_service_key) = ''
     OR p_offer_key IS NULL OR pg_catalog.btrim(p_offer_key) = ''
     OR p_offer_type NOT IN ('package', 'standalone')
     OR p_service_name_snapshot IS NULL OR pg_catalog.btrim(p_service_name_snapshot) = ''
     OR p_offer_name_snapshot IS NULL OR pg_catalog.btrim(p_offer_name_snapshot) = ''
     OR p_catalogue_version IS NULL OR pg_catalog.btrim(p_catalogue_version) = ''
     OR p_start_new IS NULL
  THEN
    RAISE EXCEPTION 'invalid_consultation_draft_selection'
      USING ERRCODE = '22023';
  END IF;

  IF p_start_new AND p_request_id IS NULL THEN
    RAISE EXCEPTION 'start_new_request_id_required'
      USING ERRCODE = '22023';
  END IF;

  IF NOT p_start_new AND p_request_id IS NOT NULL THEN
    RAISE EXCEPTION 'request_id_only_allowed_for_start_new'
      USING ERRCODE = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_customer_id::text, 0)
  );

  IF p_start_new THEN
    v_request_fingerprint := pg_catalog.encode(
      extensions.digest(
        pg_catalog.convert_to(
          pg_catalog.jsonb_build_object(
            'customer_id', p_customer_id,
            'request_id', p_request_id,
            'operation', 'start_new',
            'service_key', p_service_key,
            'offer_key', p_offer_key,
            'offer_type', p_offer_type
          )::text,
          'UTF8'
        ),
        'sha256'
      ),
      'hex'
    );

    SELECT d.* INTO v_existing
    FROM public.consultation_drafts d
    WHERE d.customer_id = p_customer_id
      AND d.start_request_id = p_request_id
    FOR UPDATE;

    IF FOUND THEN
      IF v_existing.start_request_fingerprint IS DISTINCT FROM v_request_fingerprint THEN
        RAISE EXCEPTION 'start_new_request_id_parameter_conflict'
          USING ERRCODE = 'P0001';
      END IF;

      RETURN QUERY
        SELECT d.id, d.customer_id, d.service_key, d.offer_key, d.offer_type,
               d.service_name_snapshot, d.offer_name_snapshot, d.catalogue_version,
               d.selection_snapshot, d.business_context,
               d.business_context_schema_version, d.revision, d.saved_at,
               d.state, d.created_at, d.updated_at, d.approved_at, d.approved_revision
        FROM public.consultation_drafts d
        WHERE d.id = v_existing.id;
      RETURN;
    END IF;
  END IF;

  SELECT d.* INTO v_active
  FROM public.consultation_drafts d
  WHERE d.customer_id = p_customer_id
    AND d.service_key = p_service_key
    AND d.offer_key = p_offer_key
    AND d.offer_type = p_offer_type
    AND d.state = 'active'
  FOR UPDATE;

  IF FOUND AND NOT p_start_new THEN
    RETURN QUERY
      SELECT d.id, d.customer_id, d.service_key, d.offer_key, d.offer_type,
             d.service_name_snapshot, d.offer_name_snapshot, d.catalogue_version,
             d.selection_snapshot, d.business_context,
             d.business_context_schema_version, d.revision, d.saved_at,
             d.state, d.created_at, d.updated_at, d.approved_at, d.approved_revision
      FROM public.consultation_drafts d
      WHERE d.id = v_active.id;
    RETURN;
  END IF;

  IF FOUND AND p_start_new THEN
    UPDATE public.consultation_drafts d
       SET state = 'abandoned',
           abandoned_at = pg_catalog.clock_timestamp(),
           updated_at = pg_catalog.clock_timestamp()
     WHERE d.id = v_active.id
       AND d.state = 'active';
  END IF;

  INSERT INTO public.consultation_drafts (
    customer_id, service_key, offer_key, offer_type,
    service_name_snapshot, offer_name_snapshot, catalogue_version,
    selection_snapshot, start_request_id, start_request_fingerprint
  )
  VALUES (
    p_customer_id, p_service_key, p_offer_key, p_offer_type,
    p_service_name_snapshot, p_offer_name_snapshot, p_catalogue_version,
    p_selection_snapshot,
    CASE WHEN p_start_new THEN p_request_id ELSE NULL END,
    CASE WHEN p_start_new THEN v_request_fingerprint ELSE NULL END
  )
  RETURNING id INTO v_new_id;

  RETURN QUERY
    SELECT d.id, d.customer_id, d.service_key, d.offer_key, d.offer_type,
           d.service_name_snapshot, d.offer_name_snapshot, d.catalogue_version,
           d.selection_snapshot, d.business_context,
           d.business_context_schema_version, d.revision, d.saved_at,
           d.state, d.created_at, d.updated_at, d.approved_at, d.approved_revision
    FROM public.consultation_drafts d
    WHERE d.id = v_new_id;
END;
$function$;

ALTER FUNCTION public.server_create_or_resume_consultation_draft(
  uuid, text, text, text, text, text, text, jsonb, boolean, uuid
) OWNER TO postgres;

REVOKE ALL PRIVILEGES ON FUNCTION public.server_create_or_resume_consultation_draft(
  uuid, text, text, text, text, text, text, jsonb, boolean, uuid
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.server_create_or_resume_consultation_draft(
  uuid, text, text, text, text, text, text, jsonb, boolean, uuid
) TO service_role;

CREATE FUNCTION public.save_consultation_draft(
  p_draft_id uuid,
  p_expected_revision bigint,
  p_business_context_schema_version integer,
  p_business_context jsonb
)
RETURNS TABLE (
  draft_id uuid,
  revision bigint,
  saved_at timestamptz,
  business_context_schema_version integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_customer_id uuid;
  v_state text;
  v_revision bigint;
BEGIN
  v_customer_id := auth.uid();

  IF v_customer_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required'
      USING ERRCODE = '42501';
  END IF;

  IF p_expected_revision IS NULL OR p_expected_revision < 0
     OR p_business_context_schema_version IS DISTINCT FROM 1
  THEN
    RAISE EXCEPTION 'invalid_revision_or_context_version'
      USING ERRCODE = '22023';
  END IF;

  IF NOT private.is_valid_consultation_context_v1(p_business_context) THEN
    RAISE EXCEPTION 'invalid_consultation_context_v1'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.consultation_drafts d
     SET business_context = p_business_context,
         business_context_schema_version = p_business_context_schema_version,
         revision = d.revision + 1,
         saved_at = pg_catalog.clock_timestamp(),
         updated_at = pg_catalog.clock_timestamp()
   WHERE d.id = p_draft_id
     AND d.customer_id = v_customer_id
     AND d.state = 'active'
     AND d.revision = p_expected_revision
  RETURNING d.id, d.revision, d.saved_at, d.business_context_schema_version
       INTO draft_id, revision, saved_at, business_context_schema_version;

  IF FOUND THEN
    RETURN NEXT;
    RETURN;
  END IF;

  SELECT d.state, d.revision INTO v_state, v_revision
  FROM public.consultation_drafts d
  WHERE d.id = p_draft_id AND d.customer_id = v_customer_id;

  IF NOT FOUND OR v_state <> 'active' THEN
    RAISE EXCEPTION 'draft_not_found_or_not_active'
      USING ERRCODE = 'P0002';
  END IF;

  RAISE EXCEPTION 'stale_revision; current_revision=%', v_revision
    USING ERRCODE = 'P0001';
END;
$function$;

ALTER FUNCTION public.save_consultation_draft(uuid, bigint, integer, jsonb)
  OWNER TO postgres;

REVOKE ALL PRIVILEGES ON FUNCTION public.save_consultation_draft(uuid, bigint, integer, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.save_consultation_draft(uuid, bigint, integer, jsonb)
  TO authenticated;

CREATE FUNCTION public.submit_consultation_draft(
  p_draft_id uuid,
  p_expected_revision bigint,
  p_approved boolean
)
RETURNS TABLE (
  project_id uuid,
  source_draft_id uuid,
  status text,
  submitted_at timestamptz,
  approved_revision bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_customer_id uuid;
  v_draft public.consultation_drafts%ROWTYPE;
  v_project_id uuid;
  v_submitted_at timestamptz;
  v_fingerprint text;
BEGIN
  v_customer_id := auth.uid();

  IF v_customer_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required'
      USING ERRCODE = '42501';
  END IF;

  IF p_approved IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'explicit_approval_required'
      USING ERRCODE = '22023';
  END IF;

  SELECT d.* INTO v_draft
  FROM public.consultation_drafts d
  WHERE d.id = p_draft_id
    AND d.customer_id = v_customer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'draft_not_found_or_not_owned'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_draft.state = 'converted' THEN
    IF p_expected_revision IS DISTINCT FROM v_draft.approved_revision THEN
      RAISE EXCEPTION 'stale_revision; approved_revision=%', v_draft.approved_revision
        USING ERRCODE = 'P0001';
    END IF;

    RETURN QUERY
      SELECT p.id, p.source_draft_id, p.status, p.submitted_at, v_draft.approved_revision
      FROM public.projects p
      WHERE p.source_draft_id = v_draft.id
        AND p.customer_id = v_customer_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'converted_draft_project_link_missing'
        USING ERRCODE = '23514';
    END IF;

    RETURN;
  END IF;

  IF v_draft.state <> 'active' THEN
    RAISE EXCEPTION 'draft_not_active'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_expected_revision IS DISTINCT FROM v_draft.revision THEN
    RAISE EXCEPTION 'stale_revision; current_revision=%', v_draft.revision
      USING ERRCODE = 'P0001';
  END IF;

  IF NOT private.is_valid_consultation_context_v1(v_draft.business_context)
     OR NOT private.has_meaningful_consultation_content_v1(v_draft.business_context)
  THEN
    RAISE EXCEPTION 'final_brief_incomplete'
      USING ERRCODE = '22023';
  END IF;

  v_project_id := pg_catalog.gen_random_uuid();
  v_submitted_at := pg_catalog.clock_timestamp();

  v_fingerprint := pg_catalog.encode(
    extensions.digest(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'draft_id', v_draft.id,
          'revision', v_draft.revision,
          'selection_snapshot', v_draft.selection_snapshot,
          'business_context', v_draft.business_context,
          'business_context_schema_version', v_draft.business_context_schema_version
        )::text,
        'UTF8'
      ),
      'sha256'
    ),
    'hex'
  );

  INSERT INTO public.projects (
    id, customer_id, service_key, offer_key, offer_type,
    service_name_snapshot, offer_name_snapshot, catalogue_version,
    selection_snapshot, business_context, business_context_schema_version,
    status, submitted_at, idempotency_key, request_fingerprint, source_draft_id
  )
  VALUES (
    v_project_id, v_draft.customer_id, v_draft.service_key, v_draft.offer_key, v_draft.offer_type,
    v_draft.service_name_snapshot, v_draft.offer_name_snapshot, v_draft.catalogue_version,
    v_draft.selection_snapshot, v_draft.business_context, v_draft.business_context_schema_version,
    'submitted', v_submitted_at, v_draft.id, v_fingerprint, v_draft.id
  );

  UPDATE public.consultation_drafts d
     SET state = 'converted',
         approved_at = v_submitted_at,
         approved_by = v_customer_id,
         approved_revision = v_draft.revision,
         updated_at = v_submitted_at
   WHERE d.id = v_draft.id
     AND d.customer_id = v_customer_id
     AND d.state = 'active'
     AND d.revision = p_expected_revision;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'draft_changed_during_submission'
      USING ERRCODE = '40001';
  END IF;

  RETURN QUERY
    SELECT p.id, p.source_draft_id, p.status, p.submitted_at, v_draft.revision
    FROM public.projects p
    WHERE p.id = v_project_id;
END;
$function$;

ALTER FUNCTION public.submit_consultation_draft(uuid, bigint, boolean)
  OWNER TO postgres;

REVOKE ALL PRIVILEGES ON FUNCTION public.submit_consultation_draft(uuid, bigint, boolean)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.submit_consultation_draft(uuid, bigint, boolean)
  TO authenticated;

CREATE OR REPLACE FUNCTION private.record_initial_project_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.customer_id IS NULL THEN
    RAISE EXCEPTION 'Invalid initial project state for project %', NEW.id
      USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'consultation'
     AND NEW.submitted_at IS NULL
     AND NEW.source_draft_id IS NULL
  THEN
    -- Retain correct history for pre-existing legacy consultation creation paths.
    INSERT INTO public.project_status_history (
      project_id, from_status, to_status, actor_user_id, actor_type
    )
    VALUES (NEW.id, NULL, 'consultation', NEW.customer_id, 'customer');

  ELSIF NEW.status = 'submitted'
        AND NEW.submitted_at IS NOT NULL
        AND NEW.source_draft_id IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.consultation_drafts d
          WHERE d.id = NEW.source_draft_id
            AND d.customer_id = NEW.customer_id
            AND d.state = 'active'
        )
  THEN
    INSERT INTO public.project_status_history (
      project_id, from_status, to_status, actor_user_id, actor_type
    )
    VALUES (NEW.id, NULL, 'submitted', NEW.customer_id, 'customer');

  ELSE
    RAISE EXCEPTION 'Invalid initial project state for project %', NEW.id
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

ALTER FUNCTION private.record_initial_project_status() OWNER TO postgres;

-- Retire the old direct project creation and project-context autosave path.
-- Remove both table-level and any existing column-level service_role grants.
REVOKE INSERT ON TABLE public.projects FROM PUBLIC, anon, authenticated, service_role;
REVOKE UPDATE (business_context) ON TABLE public.projects FROM service_role;

DO $revoke_legacy_project_insert$
DECLARE
  v_column text;
BEGIN
  FOR v_column IN
    SELECT cp.column_name
    FROM information_schema.column_privileges cp
    WHERE cp.table_schema = 'public'
      AND cp.table_name = 'projects'
      AND cp.grantee = 'service_role'
      AND cp.privilege_type = 'INSERT'
  LOOP
    EXECUTE pg_catalog.format(
      'REVOKE INSERT (%I) ON TABLE public.projects FROM service_role',
      v_column
    );
  END LOOP;

  IF EXISTS (
    SELECT 1
    FROM information_schema.column_privileges cp
    WHERE cp.table_schema = 'public'
      AND cp.table_name = 'projects'
      AND cp.grantee = 'service_role'
      AND cp.privilege_type = 'INSERT'
  ) OR pg_catalog.has_table_privilege('service_role', 'public.projects', 'INSERT')
  THEN
    RAISE EXCEPTION 'Legacy project INSERT privileges remain for service_role';
  END IF;

  IF pg_catalog.has_column_privilege('service_role', 'public.projects', 'business_context', 'UPDATE') THEN
    RAISE EXCEPTION 'Legacy project business_context UPDATE privilege remains for service_role';
  END IF;
END;
$revoke_legacy_project_insert$;

COMMIT;
