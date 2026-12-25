-- Defense-in-depth: revoke unnecessary table privileges from anon and authenticated roles.
-- Only steam_patch_logs and steam_app_metadata require public read-only SELECT.
-- All other tables (comments, users, batch_execution_logs, marvel_*) are accessed server-side via service_role.

BEGIN;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

GRANT SELECT ON TABLE public.steam_patch_logs TO anon, authenticated;
GRANT SELECT ON TABLE public.steam_app_metadata TO anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated;

COMMIT;
