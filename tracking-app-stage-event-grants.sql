-- Apply only to tracking-app-dev with approval for scheduled event access.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'events' AND c.relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Staging events require row security';
  END IF;
END;
$$;
GRANT SELECT (id, group_id, title, event_datetime, event_timezone, status, location, description)
  ON public.events TO authenticated;
COMMIT;
