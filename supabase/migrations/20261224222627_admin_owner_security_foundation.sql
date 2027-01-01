BEGIN;

CREATE TABLE public.admin_memberships (
  user_id uuid PRIMARY KEY
    REFERENCES auth.users (id)
    ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner'
    CONSTRAINT admin_memberships_role_check
    CHECK (role = 'owner'),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  created_by uuid
    REFERENCES auth.users (id)
    ON DELETE SET NULL
);

ALTER TABLE public.admin_memberships ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.admin_memberships
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT (user_id, role, active) ON TABLE public.admin_memberships
  TO service_role;

CREATE TABLE public.admin_activity_log (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  actor_user_id uuid NOT NULL,
  action text NOT NULL
    CONSTRAINT admin_activity_log_action_check
    CHECK (pg_catalog.char_length(action) BETWEEN 1 AND 100),
  resource_type text NOT NULL
    CONSTRAINT admin_activity_log_resource_type_check
    CHECK (pg_catalog.char_length(resource_type) BETWEEN 1 AND 100),
  resource_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CONSTRAINT admin_activity_log_metadata_check
    CHECK (
      pg_catalog.jsonb_typeof(metadata) = 'object'
      AND pg_catalog.octet_length(metadata::text) <= 4096
    ),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

COMMENT ON COLUMN public.admin_activity_log.actor_user_id IS
  'Immutable Auth user UUID snapshot; intentionally has no Auth foreign key so account deletion preserves audit attribution.';

CREATE INDEX admin_activity_log_created_at_idx
  ON public.admin_activity_log (created_at DESC);
CREATE INDEX admin_activity_log_resource_idx
  ON public.admin_activity_log (resource_type, resource_id, created_at DESC);

ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.admin_activity_log
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON TABLE public.admin_activity_log TO service_role;

CREATE FUNCTION private.prevent_admin_activity_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  RAISE EXCEPTION 'Admin activity log is append-only'
    USING ERRCODE = '55000';
END;
$function$;

ALTER FUNCTION private.prevent_admin_activity_mutation() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION private.prevent_admin_activity_mutation()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER admin_activity_log_append_only
BEFORE UPDATE OR DELETE ON public.admin_activity_log
FOR EACH ROW
EXECUTE FUNCTION private.prevent_admin_activity_mutation();

-- Grant only the fields used by the owner-only server read model. No browser
-- role receives additional access, and customer brief/context JSON stays out.
GRANT SELECT (id, display_name)
  ON TABLE public.profiles TO service_role;

GRANT SELECT (
  id,
  customer_id,
  status,
  service_name_snapshot,
  offer_name_snapshot,
  created_at,
  submitted_at
)
  ON TABLE public.projects TO service_role;

REVOKE SELECT (idempotency_key, request_fingerprint)
  ON TABLE public.projects FROM service_role;

GRANT SELECT (
  project_id,
  from_status,
  to_status,
  actor_type,
  changed_at
)
  ON TABLE public.project_status_history TO service_role;

GRANT SELECT (
  id,
  customer_id,
  service_name_snapshot,
  offer_name_snapshot,
  revision,
  saved_at,
  state,
  updated_at
)
  ON TABLE public.consultation_drafts TO service_role;

-- AI schemas are maintained outside the local migration history. Fail closed
-- if their known read contracts differ, and grant only fields used by the
-- protected list and transcript views.
DO $grant_ai_columns$
DECLARE
  v_relation pg_catalog.regclass;
  v_missing text[];
BEGIN
  v_relation := pg_catalog.to_regclass('public.ai_conversations');
  IF v_relation IS NOT NULL THEN
    SELECT pg_catalog.array_agg(required.column_name)
      INTO v_missing
    FROM pg_catalog.unnest(ARRAY['id', 'title', 'updated_at']::text[])
      AS required(column_name)
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_attribute a
      WHERE a.attrelid = v_relation
        AND a.attname = required.column_name
        AND a.attnum > 0
        AND NOT a.attisdropped
    );
    IF v_missing IS NOT NULL THEN
      RAISE EXCEPTION
        'AI conversation schema is missing required admin fields: %',
        v_missing;
    END IF;
    GRANT SELECT (id, title, updated_at)
      ON TABLE public.ai_conversations TO service_role;
  END IF;

  v_relation := pg_catalog.to_regclass('public.ai_messages');
  IF v_relation IS NOT NULL THEN
    SELECT pg_catalog.array_agg(required.column_name)
      INTO v_missing
    FROM pg_catalog.unnest(
      ARRAY['id', 'conversation_id', 'role', 'content', 'created_at']::text[]
    ) AS required(column_name)
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_attribute a
      WHERE a.attrelid = v_relation
        AND a.attname = required.column_name
        AND a.attnum > 0
        AND NOT a.attisdropped
    );
    IF v_missing IS NOT NULL THEN
      RAISE EXCEPTION
        'AI message schema is missing required transcript fields: %',
        v_missing;
    END IF;
    GRANT SELECT (id, conversation_id, role, content, created_at)
      ON TABLE public.ai_messages TO service_role;
  END IF;
END;
$grant_ai_columns$;

CREATE FUNCTION public.admin_ai_usage_page(
  p_limit integer,
  p_offset integer
)
RETURNS TABLE (usage_rows jsonb, total_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_relation pg_catalog.regclass;
  v_usage_columns text[] := ARRAY[
    'model',
    'status',
    'created_at',
    'updated_at',
    'latency_ms',
    'processing_time_ms',
    'input_tokens',
    'output_tokens',
    'total_tokens',
    'prompt_tokens',
    'completion_tokens'
  ];
  v_select_list text;
  v_order_clause text := '';
  v_query text;
  v_limit integer := LEAST(
    25,
    GREATEST(0, COALESCE(p_limit, 0))
  );
  v_offset integer := LEAST(
    249975,
    GREATEST(0, COALESCE(p_offset, 0))
  );
BEGIN
  v_relation := pg_catalog.to_regclass('public.ai_usage');
  IF v_relation IS NULL THEN
    RAISE EXCEPTION 'AI usage table is not available.';
  END IF;

  SELECT pg_catalog.string_agg(
    pg_catalog.format('usage_row.%I', a.attname),
    ', ' ORDER BY pg_catalog.array_position(v_usage_columns, a.attname)
  )
    INTO v_select_list
  FROM pg_catalog.pg_attribute a
  WHERE a.attrelid = v_relation
    AND a.attname = ANY(v_usage_columns)
    AND a.attnum > 0
    AND NOT a.attisdropped;

  IF v_select_list IS NULL THEN
    v_select_list := 'NULL::jsonb AS no_display_fields';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = v_relation
      AND a.attname = 'created_at'
      AND a.attnum > 0
      AND NOT a.attisdropped
  ) THEN
    v_order_clause := ' ORDER BY usage_row.created_at DESC';
  ELSIF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = v_relation
      AND a.attname = 'id'
      AND a.attnum > 0
      AND NOT a.attisdropped
  ) THEN
    v_order_clause := ' ORDER BY usage_row.id';
  END IF;

  v_query := pg_catalog.format(
    'WITH total AS (
       SELECT pg_catalog.count(*)::bigint AS total_count
       FROM public.ai_usage
     ),
     page_rows AS (
       SELECT %s
       FROM public.ai_usage AS usage_row%s
       LIMIT $1 OFFSET $2
     ),
     safe_rows AS (
       SELECT pg_catalog.to_jsonb(page_rows) - ''no_display_fields'' AS safe_row
       FROM page_rows
     )
     SELECT
       COALESCE(
         pg_catalog.jsonb_agg(safe_rows.safe_row)
           FILTER (WHERE safe_rows.safe_row IS NOT NULL),
         ''[]''::jsonb
       ),
       total.total_count
     FROM total
     LEFT JOIN safe_rows ON true
     GROUP BY total.total_count',
    v_select_list,
    v_order_clause
  );

  EXECUTE v_query INTO usage_rows, total_count USING v_limit, v_offset;
  RETURN NEXT;
END;
$function$;

ALTER FUNCTION public.admin_ai_usage_page(integer, integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.admin_ai_usage_page(integer, integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_ai_usage_page(integer, integer)
  TO service_role;

COMMIT;