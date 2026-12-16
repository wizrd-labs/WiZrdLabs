BEGIN;

CREATE FUNCTION public.save_project_context(
  p_project_id uuid,
  p_expected_revision integer,
  p_context jsonb
)
RETURNS TABLE (
  outcome text,
  saved_project_id uuid,
  saved_context jsonb,
  saved_updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  authenticated_customer_id uuid := auth.uid();
  next_context jsonb;
  resulting_project_id uuid;
  resulting_context jsonb;
  resulting_updated_at timestamptz;
  current_status text;
  current_revision integer;
BEGIN
  IF authenticated_customer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to save project context.'
      USING ERRCODE = '42501';
  END IF;

  IF p_project_id IS NULL
     OR p_expected_revision IS NULL
     OR p_expected_revision < 0
     OR p_expected_revision >= 2147483647
  THEN
    RAISE EXCEPTION 'Project ID or expected revision is invalid.'
      USING ERRCODE = '23514';
  END IF;

  IF p_context IS NULL
     OR pg_catalog.jsonb_typeof(p_context) <> 'object'
  THEN
    RAISE EXCEPTION 'Project context has an invalid structure.'
      USING ERRCODE = '23514';
  END IF;

  IF pg_catalog.jsonb_object_length(p_context) <> 4
     OR NOT (p_context ?& ARRAY['answers', 'notes', 'briefEdits', 'acceptedAt'])
  THEN
    RAISE EXCEPTION 'Project context has unsupported or missing fields.'
      USING ERRCODE = '23514';
  END IF;

  IF pg_catalog.jsonb_typeof(p_context -> 'answers') <> 'object'
     OR pg_catalog.jsonb_typeof(p_context -> 'briefEdits') <> 'object'
     OR pg_catalog.jsonb_typeof(p_context -> 'notes') <> 'array'
     OR (
       pg_catalog.jsonb_typeof(p_context -> 'acceptedAt') <> 'null'
       AND pg_catalog.jsonb_typeof(p_context -> 'acceptedAt') <> 'number'
     )
  THEN
    RAISE EXCEPTION 'Project context has an invalid structure.'
      USING ERRCODE = '23514';
  END IF;

  IF pg_catalog.jsonb_array_length(p_context -> 'notes') > 100 THEN
    RAISE EXCEPTION 'Project context contains too many notes.'
      USING ERRCODE = '23514';
  END IF;

  IF pg_catalog.jsonb_typeof(p_context -> 'acceptedAt') = 'number' THEN
    IF (p_context ->> 'acceptedAt') !~ '^[0-9]+$'
       OR (p_context ->> 'acceptedAt')::numeric > 9007199254740991
    THEN
      RAISE EXCEPTION 'Project context acceptedAt is invalid.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_each(p_context -> 'answers') AS answer(key, value)
    WHERE pg_catalog.char_length(answer.key) NOT BETWEEN 1 AND 100
       OR pg_catalog.jsonb_typeof(answer.value) <> 'string'
       OR pg_catalog.char_length(answer.value #>> '{}') > 4000
  ) OR pg_catalog.jsonb_object_length(p_context -> 'answers') > 80
     OR EXISTS (
       SELECT 1
       FROM pg_catalog.jsonb_each(p_context -> 'briefEdits') AS edit(key, value)
       WHERE pg_catalog.char_length(edit.key) NOT BETWEEN 1 AND 100
          OR pg_catalog.jsonb_typeof(edit.value) <> 'string'
          OR pg_catalog.char_length(edit.value #>> '{}') > 4000
     )
     OR pg_catalog.jsonb_object_length(p_context -> 'briefEdits') > 80
     OR EXISTS (
       SELECT 1
       FROM pg_catalog.jsonb_array_elements(p_context -> 'notes') AS note(value)
       WHERE pg_catalog.jsonb_typeof(note.value) <> 'string'
          OR pg_catalog.char_length(note.value #>> '{}') > 4000
     )
  THEN
    RAISE EXCEPTION 'Project context contains invalid text values.'
      USING ERRCODE = '23514';
  END IF;

  IF pg_catalog.octet_length(p_context::text) > 16384 THEN
    RAISE EXCEPTION 'Project context exceeds the 16 KB limit.'
      USING ERRCODE = '54000';
  END IF;

  next_context := pg_catalog.jsonb_build_object(
    'version', 1,
    'revision', p_expected_revision + 1,
    'savedAt', pg_catalog.clock_timestamp(),
    'answers', p_context -> 'answers',
    'notes', p_context -> 'notes',
    'briefEdits', p_context -> 'briefEdits',
    'acceptedAt', p_context -> 'acceptedAt'
  );

  IF pg_catalog.octet_length(next_context::text) > 16384 THEN
    RAISE EXCEPTION 'Saved project context exceeds the 16 KB database limit.'
      USING ERRCODE = '54000';
  END IF;

  UPDATE public.projects AS project
  SET business_context = next_context
  WHERE project.id = p_project_id
    AND project.customer_id = authenticated_customer_id
    AND project.status = 'consultation'
    AND CASE
      WHEN project.business_context IS NULL THEN 0
      WHEN pg_catalog.jsonb_typeof(project.business_context) = 'object'
           AND project.business_context ? 'version'
           AND project.business_context ->> 'version' = '1'
           AND pg_catalog.jsonb_typeof(project.business_context -> 'revision') = 'number'
           AND (project.business_context ->> 'revision') ~ '^[0-9]+$'
        THEN CASE
          WHEN (project.business_context ->> 'revision')::numeric
               BETWEEN 0 AND 2147483646
            THEN (project.business_context ->> 'revision')::integer
          ELSE -1
        END
      WHEN pg_catalog.jsonb_typeof(project.business_context) = 'object'
           AND NOT (project.business_context ? 'version')
        THEN 0
      ELSE -1
    END = p_expected_revision
  RETURNING
    project.id,
    project.business_context,
    project.updated_at
  INTO
    resulting_project_id,
    resulting_context,
    resulting_updated_at;

  IF FOUND THEN
    RETURN QUERY
    SELECT
      'saved'::text,
      resulting_project_id,
      resulting_context,
      resulting_updated_at;
    RETURN;
  END IF;

  SELECT
    project.status,
    CASE
      WHEN project.business_context IS NULL THEN 0
      WHEN pg_catalog.jsonb_typeof(project.business_context) = 'object'
           AND project.business_context ? 'version'
           AND project.business_context ->> 'version' = '1'
           AND pg_catalog.jsonb_typeof(project.business_context -> 'revision') = 'number'
           AND (project.business_context ->> 'revision') ~ '^[0-9]+$'
        THEN CASE
          WHEN (project.business_context ->> 'revision')::numeric
               BETWEEN 0 AND 2147483646
            THEN (project.business_context ->> 'revision')::integer
          ELSE -1
        END
      WHEN pg_catalog.jsonb_typeof(project.business_context) = 'object'
           AND NOT (project.business_context ? 'version')
        THEN 0
      ELSE -1
    END
  INTO current_status, current_revision
  FROM public.projects AS project
  WHERE project.id = p_project_id
    AND project.customer_id = authenticated_customer_id;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 'inaccessible'::text, NULL::uuid, NULL::jsonb, NULL::timestamptz;
    RETURN;
  END IF;

  IF current_status <> 'consultation'
     OR current_revision <> p_expected_revision
  THEN
    RETURN QUERY
    SELECT 'conflict'::text, NULL::uuid, NULL::jsonb, NULL::timestamptz;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT 'conflict'::text, NULL::uuid, NULL::jsonb, NULL::timestamptz;
END;
$function$;

ALTER FUNCTION public.save_project_context(uuid, integer, jsonb)
  OWNER TO postgres;

REVOKE ALL PRIVILEGES
ON FUNCTION public.save_project_context(uuid, integer, jsonb)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE
ON FUNCTION public.save_project_context(uuid, integer, jsonb)
TO authenticated;

COMMIT;