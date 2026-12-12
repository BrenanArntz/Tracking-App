-- Apply only to tracking-app-dev. Keep existing Tracker photos and URLs readable.
BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('gowitness-team-photos', 'gowitness-team-photos', false, 1048576, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.team_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_photos ADD COLUMN IF NOT EXISTS gowitness_object_path text;
CREATE INDEX IF NOT EXISTS gowitness_team_photos_path_idx ON public.team_photos (gowitness_object_path)
  WHERE gowitness_object_path IS NOT NULL;

CREATE OR REPLACE FUNCTION public.gowitness_can_read_team_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.team_photos p WHERE p.gowitness_object_path = p_path
      AND (public.is_super_admin() OR p.group_id = public.current_profile_group_id())
  );
$$;

DROP POLICY IF EXISTS gowitness_team_photo_upload ON storage.objects;
CREATE POLICY gowitness_team_photo_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'gowitness-team-photos' AND public.current_profile_group_id() IS NOT NULL
    AND split_part(name, '/', 1) = auth.uid()::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
  );
DROP POLICY IF EXISTS gowitness_team_photo_read ON storage.objects;
CREATE POLICY gowitness_team_photo_read ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'gowitness-team-photos' AND public.gowitness_can_read_team_photo(name)
  );

CREATE OR REPLACE FUNCTION public.gowitness_team_photos(p_after text DEFAULT NULL)
RETURNS TABLE (id text, team_id text, team_name text, uploader_id text, uploader_name text,
  photo_date date, uploaded_at timestamptz, caption text, legacy_url text, object_path text, can_remove boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id, p.group_id, g.name, p.author_id, p.author_name, p.photo_date, p.created_at,
    p.note, p.photo_url, p.gowitness_object_path, coalesce(
      p.author_id = public.current_profile_id()
      OR (p.group_id = public.current_profile_group_id() AND public.is_group_leader(p.group_id)), false)
  FROM public.team_photos p JOIN public.groups g ON g.id = p.group_id
  WHERE auth.uid() IS NOT NULL AND (public.is_super_admin() OR p.group_id = public.current_profile_group_id())
    AND (p_after IS NULL OR p.id > p_after)
  ORDER BY p.id
  LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_save_team_photo(
  p_id text, p_team text, p_path text, p_date date, p_caption text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR p_team IS NULL OR p_team IS DISTINCT FROM public.current_profile_group_id()
    OR p_path IS NULL OR split_part(p_path, '/', 1) <> auth.uid()::text
    OR p_path !~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
    OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'gowitness-team-photos' AND name = p_path)
  THEN
    RAISE EXCEPTION 'Team photo upload denied' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL OR p_id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    OR p_date IS NULL OR NOT isfinite(p_date) OR length(coalesce(p_caption, '')) > 120
  THEN
    RAISE EXCEPTION 'Invalid photo details' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.team_photos (id, group_id, author_id, author_name, photo_url, photo_date, note, gowitness_object_path)
  SELECT p_id, p_team, actor, u.full_name, '', p_date, coalesce(p_caption, ''), p_path
  FROM public.users u WHERE u.auth_user_id = actor
  ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.team_photos p WHERE p.id = p_id AND p.author_id = actor AND p.group_id = p_team
      AND p.gowitness_object_path = p_path AND p.photo_date = p_date AND p.note = coalesce(p_caption, '')
  ) THEN
    RAISE EXCEPTION 'Photo ID already in use' USING ERRCODE = '23505';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_remove_team_photo(p_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.team_photos p WHERE auth.uid() IS NOT NULL AND p.id = p_id
    AND (p.author_id = public.current_profile_id() OR (
      p.group_id = public.current_profile_group_id() AND public.is_group_leader(p.group_id)));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team photo removal denied' USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_can_read_team_photo(text), public.gowitness_team_photos(text),
  public.gowitness_save_team_photo(text,text,text,date,text), public.gowitness_remove_team_photo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_can_read_team_photo(text), public.gowitness_team_photos(text),
  public.gowitness_save_team_photo(text,text,text,date,text), public.gowitness_remove_team_photo(text) TO authenticated;
COMMIT;
