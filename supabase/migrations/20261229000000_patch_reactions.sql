-- One-click patch reaction poll (good / ok / bad)
-- Applied to project tegcpthryxbgxggyfafz

BEGIN;

CREATE TABLE IF NOT EXISTS public.patch_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patch_log_id uuid NOT NULL REFERENCES public.steam_patch_logs(id) ON DELETE CASCADE,
  voter_hash text NOT NULL,
  reaction text NOT NULL CHECK (reaction IN ('good', 'ok', 'bad')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patch_log_id, voter_hash)
);

CREATE INDEX IF NOT EXISTS idx_patch_reactions_patch_log_id
  ON public.patch_reactions (patch_log_id);

ALTER TABLE public.patch_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow service role full access" ON public.patch_reactions;
CREATE POLICY "Allow service role full access"
  ON public.patch_reactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- All reads/writes go through Next.js API routes using service_role.
REVOKE ALL ON TABLE public.patch_reactions FROM anon, authenticated;

COMMIT;
