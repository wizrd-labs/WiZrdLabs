BEGIN;

CREATE TABLE public.projects (
  id uuid NOT NULL DEFAULT pg_catalog.gen_random_uuid(),
  customer_id uuid NOT NULL,
  service_key text NOT NULL,
  offer_key text NOT NULL,
  offer_type text NOT NULL,
  service_name_snapshot text NOT NULL,
  offer_name_snapshot text NOT NULL,
  catalogue_version text NOT NULL,
  selection_snapshot jsonb NOT NULL,
  business_context jsonb,
  status text NOT NULL DEFAULT 'consultation',
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  submitted_at timestamptz,
  idempotency_key uuid NOT NULL,
  request_fingerprint text NOT NULL,

  CONSTRAINT projects_pkey
    PRIMARY KEY (id),

  CONSTRAINT projects_customer_id_fkey
    FOREIGN KEY (customer_id)
    REFERENCES auth.users (id)
    ON DELETE CASCADE,

  CONSTRAINT projects_offer_type_check
    CHECK (offer_type IN ('package', 'standalone')),

  CONSTRAINT projects_status_check
    CHECK (
      status IN (
        'consultation',
        'submitted',
        'under_review',
        'active',
        'completed',
        'cancelled'
      )
    ),

  CONSTRAINT projects_status_submitted_at_check
    CHECK (
      (status = 'consultation' AND submitted_at IS NULL)
      OR (
        status IN ('submitted', 'under_review', 'active', 'completed')
        AND submitted_at IS NOT NULL
      )
      OR status = 'cancelled'
    ),

  CONSTRAINT projects_selection_snapshot_valid_check
    CHECK (
      (
        pg_catalog.jsonb_typeof(selection_snapshot) = 'object'
        AND pg_catalog.octet_length(selection_snapshot::text) <= 65536

        AND pg_catalog.jsonb_typeof(selection_snapshot -> 'service') = 'object'
        AND pg_catalog.jsonb_typeof(selection_snapshot -> 'offer') = 'object'

        AND pg_catalog.jsonb_typeof(
          selection_snapshot -> 'catalogueVersion'
        ) = 'string'
        AND selection_snapshot ->> 'catalogueVersion' = catalogue_version

        AND pg_catalog.jsonb_typeof(
          selection_snapshot #> '{service,id}'
        ) = 'string'
        AND selection_snapshot #>> '{service,id}' = service_key

        AND pg_catalog.jsonb_typeof(
          selection_snapshot #> '{service,name}'
        ) = 'string'
        AND selection_snapshot #>> '{service,name}' = service_name_snapshot

        AND pg_catalog.jsonb_typeof(
          selection_snapshot #> '{offer,id}'
        ) = 'string'
        AND selection_snapshot #>> '{offer,id}' = offer_key

        AND pg_catalog.jsonb_typeof(
          selection_snapshot #> '{offer,type}'
        ) = 'string'
        AND selection_snapshot #>> '{offer,type}' = offer_type

        AND pg_catalog.jsonb_typeof(
          selection_snapshot #> '{offer,name}'
        ) = 'string'
        AND selection_snapshot #>> '{offer,name}' = offer_name_snapshot

        -- These keys must be present. Their values may intentionally be JSON null.
        AND (selection_snapshot -> 'service') ? 'commercialTerms'
        AND (selection_snapshot -> 'offer') ? 'price'
      ) IS TRUE
    ),

  CONSTRAINT projects_business_context_valid_check
    CHECK (
      business_context IS NULL
      OR (
        (
          pg_catalog.jsonb_typeof(business_context) = 'object'
          AND pg_catalog.octet_length(business_context::text) <= 16384
        ) IS TRUE
      )
    ),

  CONSTRAINT projects_request_fingerprint_check
    CHECK (request_fingerprint ~ '^[0-9A-Fa-f]{64}$'),

  CONSTRAINT projects_customer_idempotency_key_key
    UNIQUE (customer_id, idempotency_key)
);

CREATE INDEX projects_customer_updated_at_idx
  ON public.projects (customer_id, updated_at);

CREATE TABLE public.project_status_history (
  id uuid NOT NULL DEFAULT pg_catalog.gen_random_uuid(),
  project_id uuid NOT NULL,
  from_status text,
  to_status text NOT NULL,
  actor_user_id uuid,
  actor_type text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT project_status_history_pkey
    PRIMARY KEY (id),

  CONSTRAINT project_status_history_project_id_fkey
    FOREIGN KEY (project_id)
    REFERENCES public.projects (id)
    ON DELETE CASCADE,

  CONSTRAINT project_status_history_actor_user_id_fkey
    FOREIGN KEY (actor_user_id)
    REFERENCES auth.users (id)
    ON DELETE SET NULL,

  CONSTRAINT project_status_history_from_status_check
    CHECK (
      from_status IS NULL
      OR from_status IN (
        'consultation',
        'submitted',
        'under_review',
        'active',
        'completed',
        'cancelled'
      )
    ),

  CONSTRAINT project_status_history_to_status_check
    CHECK (
      to_status IN (
        'consultation',
        'submitted',
        'under_review',
        'active',
        'completed',
        'cancelled'
      )
    ),

  CONSTRAINT project_status_history_actor_type_check
    CHECK (actor_type IN ('customer', 'system')),

  CONSTRAINT project_status_history_actor_consistency_check
    CHECK (
      actor_type = 'customer'
      OR (actor_type = 'system' AND actor_user_id IS NULL)
    )
);

CREATE INDEX project_status_history_project_changed_at_idx
  ON public.project_status_history (project_id, changed_at);

-- Enforce at most one initial event per project.
CREATE UNIQUE INDEX project_status_history_one_initial_event_idx
  ON public.project_status_history (project_id)
  WHERE from_status IS NULL;

CREATE FUNCTION private.touch_project_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$function$;

ALTER FUNCTION private.touch_project_updated_at()
  OWNER TO postgres;

CREATE FUNCTION private.record_initial_project_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM 'consultation'
     OR NEW.submitted_at IS NOT NULL
     OR NEW.customer_id IS NULL
  THEN
    RAISE EXCEPTION
      'Invalid initial project state for project %',
      NEW.id
      USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.project_status_history (
    project_id,
    from_status,
    to_status,
    actor_user_id,
    actor_type
  )
  VALUES (
    NEW.id,
    NULL,
    'consultation',
    NEW.customer_id,
    'customer'
  );

  RETURN NEW;
END;
$function$;

ALTER FUNCTION private.record_initial_project_status()
  OWNER TO postgres;

CREATE TRIGGER projects_touch_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION private.touch_project_updated_at();

CREATE TRIGGER projects_record_initial_status
AFTER INSERT ON public.projects
FOR EACH ROW
EXECUTE FUNCTION private.record_initial_project_status();

REVOKE ALL PRIVILEGES ON FUNCTION private.touch_project_updated_at()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.record_initial_project_status()
FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY projects_select_own
ON public.projects
FOR SELECT
TO authenticated
USING (customer_id = (SELECT auth.uid()));

CREATE POLICY project_status_history_select_own
ON public.project_status_history
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.projects AS p
    WHERE p.id = project_status_history.project_id
      AND p.customer_id = (SELECT auth.uid())
  )
);

REVOKE ALL PRIVILEGES ON TABLE public.projects
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES (
  id,
  customer_id,
  service_key,
  offer_key,
  offer_type,
  service_name_snapshot,
  offer_name_snapshot,
  catalogue_version,
  selection_snapshot,
  business_context,
  status,
  created_at,
  updated_at,
  submitted_at,
  idempotency_key,
  request_fingerprint
)
ON TABLE public.projects
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public.project_status_history
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES (
  id,
  project_id,
  from_status,
  to_status,
  actor_user_id,
  actor_type,
  changed_at
)
ON TABLE public.project_status_history
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  customer_id,
  service_key,
  offer_key,
  offer_type,
  service_name_snapshot,
  offer_name_snapshot,
  catalogue_version,
  selection_snapshot,
  business_context,
  status,
  created_at,
  updated_at,
  submitted_at
)
ON TABLE public.projects
TO authenticated;

GRANT SELECT (
  id,
  project_id,
  from_status,
  to_status,
  actor_type,
  changed_at
)
ON TABLE public.project_status_history
TO authenticated;

GRANT SELECT (
  id,
  customer_id,
  status,
  idempotency_key,
  request_fingerprint
)
ON TABLE public.projects
TO service_role;

GRANT INSERT (
  customer_id,
  service_key,
  offer_key,
  offer_type,
  service_name_snapshot,
  offer_name_snapshot,
  catalogue_version,
  selection_snapshot,
  business_context,
  idempotency_key,
  request_fingerprint
)
ON TABLE public.projects
TO service_role;

GRANT UPDATE (business_context)
ON TABLE public.projects
TO service_role;

COMMIT;
