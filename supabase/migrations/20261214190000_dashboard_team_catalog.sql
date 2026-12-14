BEGIN;

CREATE OR REPLACE FUNCTION public.dashboard_team_catalog()
RETURNS TABLE(id TEXT, name TEXT)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT groups.id, groups.name
  FROM public.groups AS groups
  WHERE auth.uid() IS NOT NULL
  ORDER BY groups.name, groups.id
$$;

REVOKE ALL ON FUNCTION public.dashboard_team_catalog() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dashboard_team_catalog() TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
