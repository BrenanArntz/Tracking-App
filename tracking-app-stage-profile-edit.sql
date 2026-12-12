-- Apply only to tracking-app-dev. Keep sign-in email and authorization in the existing account.
BEGIN;
CREATE TABLE IF NOT EXISTS public.gowitness_profiles (
  account_id text PRIMARY KEY REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  username text UNIQUE CHECK (username ~ '^[a-z0-9]{3,30}$'),
  display_name text NOT NULL DEFAULT '' CHECK (display_name ~ '^[A-Z0-9a-z]{0,10}$'),
  city text NOT NULL DEFAULT '' CHECK (length(city) <= 120),
  church text NOT NULL DEFAULT '' CHECK (length(church) <= 120),
  birthday date CHECK (extract(year FROM birthday) = 2000),
  photo_path text
);
ALTER TABLE public.gowitness_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gowitness_profiles FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('gowitness-profile-photos', 'gowitness-profile-photos', false, 1048576, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.gowitness_can_read_profile_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.gowitness_profiles p
    WHERE p.account_id = public.current_profile_id() AND p.photo_path = p_path
  );
$$;

DROP POLICY IF EXISTS gowitness_profile_photo_upload ON storage.objects;
CREATE POLICY gowitness_profile_photo_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'gowitness-profile-photos' AND public.current_profile_id() IS NOT NULL
    AND split_part(name, '/', 1) = auth.uid()::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
  );
DROP POLICY IF EXISTS gowitness_profile_photo_read ON storage.objects;
CREATE POLICY gowitness_profile_photo_read ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'gowitness-profile-photos' AND public.gowitness_can_read_profile_photo(name)
  );

CREATE OR REPLACE FUNCTION public.gowitness_chat_profile()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'id', u.auth_user_id, 'name', u.full_name, 'created_at', u.created_at,
    'profile', jsonb_build_object(
      'username', p.username, 'firstName', substring(btrim(u.full_name) from '^[^[:space:]]+'),
      'lastName', regexp_replace(btrim(u.full_name), '^[^[:space:]]+[[:space:]]*', ''),
      'displayName', p.display_name, 'email', u.email, 'city', p.city, 'church', p.church,
      'birthMonth', extract(month FROM p.birthday), 'birthDay', extract(day FROM p.birthday),
      'photoPath', p.photo_path
    ),
    'team', CASE WHEN g.id IS NOT NULL THEN jsonb_build_object(
      'id', g.id, 'name', g.name, 'role', u.role,
      'members', (SELECT count(*) FROM public.users member WHERE member.group_id = g.id)
    ) END
  )
  FROM public.users u
  LEFT JOIN public.groups g ON g.id = u.group_id
  LEFT JOIN public.gowitness_profiles p ON p.account_id = u.auth_user_id
  WHERE auth.uid() IS NOT NULL AND u.auth_user_id = public.current_profile_id();
$$;

CREATE OR REPLACE FUNCTION public.gowitness_save_my_profile(
  p_profile jsonb, p_photo_changed boolean, p_photo_path text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  legacy_name text;
  first_name text := coalesce(btrim(p_profile->>'firstName'), '');
  last_name text := coalesce(btrim(p_profile->>'lastName'), '');
  chosen_username text := nullif(lower(btrim(p_profile->>'username')), '');
  chosen_display text := coalesce(btrim(p_profile->>'displayName'), '');
  chosen_city text := coalesce(btrim(p_profile->>'city'), '');
  chosen_church text := coalesce(btrim(p_profile->>'church'), '');
  birth_month integer := nullif(p_profile->>'birthMonth','')::integer;
  birth_day integer := nullif(p_profile->>'birthDay','')::integer;
  chosen_birthday date;
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  SELECT u.full_name INTO STRICT legacy_name FROM public.users u WHERE u.auth_user_id = actor FOR UPDATE;
  -- Preserve existing Tracker names if the user only edits other fields.
  IF (first_name IS DISTINCT FROM substring(btrim(legacy_name) from '^[^[:space:]]+')
      AND first_name !~ '^[A-Za-z]{1,80}$')
    OR (last_name IS DISTINCT FROM regexp_replace(btrim(legacy_name), '^[^[:space:]]+[[:space:]]*', '')
      AND last_name !~ '^[A-Za-z]{0,80}$')
    OR (chosen_username IS NOT NULL AND chosen_username !~ '^[a-z0-9]{3,30}$')
    OR chosen_display !~ '^[A-Za-z0-9]{0,10}$'
    OR length(chosen_city) > 120 OR length(chosen_church) > 120
    OR chosen_city ~ '[[:cntrl:]]' OR chosen_church ~ '[[:cntrl:]]'
    OR ((birth_month IS NULL) <> (birth_day IS NULL))
  THEN
    RAISE EXCEPTION 'Invalid profile details' USING ERRCODE = '22023';
  END IF;
  IF birth_month IS NOT NULL THEN chosen_birthday := make_date(2000, birth_month, birth_day); END IF;
  IF p_photo_changed AND p_photo_path IS NOT NULL AND (
    split_part(p_photo_path, '/', 1) <> auth.uid()::text OR p_photo_path !~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
    OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'gowitness-profile-photos' AND name = p_photo_path)
  ) THEN
    RAISE EXCEPTION 'Profile photo unavailable' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.gowitness_profiles AS p (account_id, username, display_name, city, church, birthday, photo_path)
  VALUES (actor, chosen_username, chosen_display, chosen_city, chosen_church, chosen_birthday,
    CASE WHEN p_photo_changed THEN p_photo_path END)
  ON CONFLICT (account_id) DO UPDATE SET username = EXCLUDED.username, display_name = EXCLUDED.display_name,
    city = EXCLUDED.city, church = EXCLUDED.church, birthday = EXCLUDED.birthday,
    photo_path = CASE WHEN p_photo_changed THEN EXCLUDED.photo_path ELSE p.photo_path END;

  IF first_name IS DISTINCT FROM substring(btrim(legacy_name) from '^[^[:space:]]+')
    OR last_name IS DISTINCT FROM regexp_replace(btrim(legacy_name), '^[^[:space:]]+[[:space:]]*', '')
  THEN
    UPDATE public.users SET full_name = concat_ws(' ', first_name, nullif(last_name,'')) WHERE auth_user_id = actor;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_can_read_profile_photo(text), public.gowitness_chat_profile(),
  public.gowitness_save_my_profile(jsonb,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_can_read_profile_photo(text), public.gowitness_chat_profile(),
  public.gowitness_save_my_profile(jsonb,boolean,text) TO authenticated;
COMMIT;
