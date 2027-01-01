BEGIN;

CREATE TABLE public.customer_reviews (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_name text NOT NULL
    CONSTRAINT customer_reviews_author_name_length_check
    CHECK (pg_catalog.char_length(pg_catalog.btrim(author_name)) BETWEEN 1 AND 80),
  body text NOT NULL
    CONSTRAINT customer_reviews_body_length_check
    CHECK (pg_catalog.char_length(pg_catalog.btrim(body)) BETWEEN 1 AND 2000),
  links text[] NOT NULL DEFAULT '{}'
    CONSTRAINT customer_reviews_links_check
    CHECK (
      pg_catalog.cardinality(links) <= 5
      AND pg_catalog.array_position(links, NULL) IS NULL
    ),
  photo_paths text[] NOT NULL DEFAULT '{}'
    CONSTRAINT customer_reviews_photos_check
    CHECK (
      pg_catalog.cardinality(photo_paths) <= 4
      AND pg_catalog.array_position(photo_paths, NULL) IS NULL
    ),
  status text NOT NULL DEFAULT 'pending'
    CONSTRAINT customer_reviews_status_check
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  moderated_at timestamptz,
  CONSTRAINT customer_reviews_project_id_key UNIQUE (project_id),
  CONSTRAINT customer_reviews_moderation_timestamp_check
    CHECK (
      (status = 'pending' AND moderated_at IS NULL)
      OR (status IN ('approved', 'rejected') AND moderated_at IS NOT NULL)
    )
);

CREATE INDEX customer_reviews_approved_feed_idx
  ON public.customer_reviews (created_at DESC, id DESC)
  WHERE status = 'approved';

CREATE INDEX customer_reviews_customer_created_at_idx
  ON public.customer_reviews (customer_id, created_at DESC);

CREATE OR REPLACE FUNCTION private.validate_customer_review_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_value text;
BEGIN
  IF NEW.status IS DISTINCT FROM 'pending' OR NEW.moderated_at IS NOT NULL THEN
    RAISE EXCEPTION 'Customer reviews must be submitted pending moderation'
      USING ERRCODE = 'check_violation';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.projects AS p
    WHERE p.id = NEW.project_id
      AND p.customer_id = NEW.customer_id
      AND p.status = 'completed'
  ) THEN
    RAISE EXCEPTION 'Reviews require an owned completed project'
      USING ERRCODE = 'check_violation';
  END IF;

  FOREACH v_value IN ARRAY NEW.links LOOP
    IF pg_catalog.char_length(v_value) > 2048
      OR v_value !~ '^https?://[^[:space:]]+$'
      OR v_value ~ '[[:cntrl:]]'
    THEN
      RAISE EXCEPTION 'Review links must be valid HTTP(S) addresses'
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  FOREACH v_value IN ARRAY NEW.photo_paths LOOP
    IF v_value !~ (
      '^' || NEW.customer_id::text ||
      '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
    ) THEN
      RAISE EXCEPTION 'Review photo paths must be unique customer-scoped objects'
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER customer_reviews_validate_insert
  BEFORE INSERT ON public.customer_reviews
  FOR EACH ROW
  EXECUTE FUNCTION private.validate_customer_review_insert();

CREATE OR REPLACE FUNCTION private.enforce_customer_review_moderation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF pg_catalog.to_jsonb(NEW) - 'status' - 'moderated_at'
    IS DISTINCT FROM pg_catalog.to_jsonb(OLD) - 'status' - 'moderated_at'
  THEN
    RAISE EXCEPTION 'Review content cannot be edited during moderation'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
      OR NEW.status NOT IN ('approved', 'rejected')
      OR OLD.status <> 'pending'
    THEN
      RAISE EXCEPTION 'Only an administrator may moderate a pending review'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    NEW.moderated_at := pg_catalog.clock_timestamp();
  ELSIF NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
    RAISE EXCEPTION 'The moderation timestamp is managed by the database'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER customer_reviews_enforce_moderation
  BEFORE UPDATE ON public.customer_reviews
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_customer_review_moderation();

REVOKE ALL PRIVILEGES ON FUNCTION private.validate_customer_review_insert()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION private.enforce_customer_review_moderation()
  FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.customer_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.customer_reviews
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL PRIVILEGES (
  id,
  customer_id,
  project_id,
  author_name,
  body,
  links,
  photo_paths,
  status,
  created_at,
  moderated_at
)
ON TABLE public.customer_reviews
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (id, author_name, body, links, created_at)
  ON TABLE public.customer_reviews
  TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.customer_reviews TO service_role;

CREATE POLICY customer_reviews_approved_read
  ON public.customer_reviews
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'customer-review-photos',
  'customer-review-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

COMMIT;
