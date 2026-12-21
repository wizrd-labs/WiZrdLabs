BEGIN;

CREATE TABLE public.customer_reviews (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL
    CONSTRAINT customer_reviews_author_name_length_check
    CHECK (pg_catalog.char_length(pg_catalog.btrim(author_name)) BETWEEN 1 AND 80),
  body text NOT NULL
    CONSTRAINT customer_reviews_body_length_check
    CHECK (pg_catalog.char_length(pg_catalog.btrim(body)) BETWEEN 1 AND 2000),
  links text[] NOT NULL DEFAULT '{}'
    CONSTRAINT customer_reviews_links_count_check
    CHECK (
      pg_catalog.cardinality(links) <= 5
      AND pg_catalog.array_position(links, NULL) IS NULL
    ),
  photo_paths text[] NOT NULL DEFAULT '{}'
    CONSTRAINT customer_reviews_photos_count_check
    CHECK (
      pg_catalog.cardinality(photo_paths) <= 4
      AND pg_catalog.array_position(photo_paths, NULL) IS NULL
    ),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX customer_reviews_created_at_id_idx
  ON public.customer_reviews (created_at DESC, id DESC);

ALTER TABLE public.customer_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.customer_reviews
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (id, author_name, body, links, photo_paths, created_at)
  ON TABLE public.customer_reviews
  TO anon, authenticated;
GRANT SELECT, INSERT
  ON TABLE public.customer_reviews
  TO service_role;

CREATE POLICY customer_reviews_public_read
  ON public.customer_reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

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
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

COMMIT;
