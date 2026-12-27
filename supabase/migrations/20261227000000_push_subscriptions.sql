-- Web Push subscriptions for new patch notifications
-- Applied to project tegcpthryxbgxggyfafz

BEGIN;

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow service role full access" ON public.push_subscriptions;
CREATE POLICY "Allow service role full access"
  ON public.push_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Defense-in-depth: browsers must never read or write subscriptions directly.
-- All access goes through Next.js API routes using service_role.
REVOKE ALL ON TABLE public.push_subscriptions FROM anon, authenticated;

COMMIT;
