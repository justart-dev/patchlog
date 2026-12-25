-- Anonymous nickname + password comments migration
-- Applied to project tegcpthryxbgxggyfafz

BEGIN;

ALTER TABLE public.comments ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS author_name text;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS author_tag text;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS ip_hash text;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

UPDATE public.comments c
SET
  author_name = COALESCE(
    NULLIF(TRIM(u.username), ''),
    NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''),
    '익명'
  ),
  is_admin = (LOWER(COALESCE(u.first_name, '')) = 'patchlog')
FROM public.users u
WHERE c.user_id = u.id
  AND c.author_name IS NULL;

UPDATE public.comments
SET author_name = '익명'
WHERE author_name IS NULL OR TRIM(author_name) = '';

ALTER TABLE public.comments ALTER COLUMN author_name SET DEFAULT '익명';
ALTER TABLE public.comments ALTER COLUMN author_name SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_comments_patch_log_created
  ON public.comments (patch_log_id, created_at)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_comments_ip_hash_created
  ON public.comments (ip_hash, created_at DESC)
  WHERE ip_hash IS NOT NULL;

-- Tighten RLS: disallow direct anon PostgREST reads so password_hash / ip_hash are never exposed.
-- All comment reads/writes go through Next.js API routes using service_role.
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read comments" ON public.comments;
DROP POLICY IF EXISTS "Users can manage own comments" ON public.comments;
DROP POLICY IF EXISTS "Allow service role full access" ON public.comments;
CREATE POLICY "Allow service role full access"
  ON public.comments
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

COMMIT;
