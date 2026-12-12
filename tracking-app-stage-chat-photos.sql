-- Apply only to tracking-app-dev. Leave Brennan's legacy photo bucket and URLs intact.
BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('gowitness-chat-photos', 'gowitness-chat-photos', false, 1048576, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE TABLE IF NOT EXISTS gowitness_internal.chat_photos (
  chat_id text PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE,
  object_path text NOT NULL
);
ALTER TABLE gowitness_internal.chat_photos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.chat_photos FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS gowitness_chat_photos_path_idx ON gowitness_internal.chat_photos (object_path);

CREATE OR REPLACE FUNCTION public.gowitness_can_read_chat_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM gowitness_internal.chat_photos p JOIN public.chat_logs c ON c.id = p.chat_id
    WHERE p.object_path = p_path AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR public.gowitness_chat_in_my_team(c.id))
  );
$$;

DROP POLICY IF EXISTS gowitness_chat_photo_upload ON storage.objects;
CREATE POLICY gowitness_chat_photo_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'gowitness-chat-photos' AND public.current_profile_id() IS NOT NULL
    AND split_part(name, '/', 1) = auth.uid()::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
  );
DROP POLICY IF EXISTS gowitness_chat_photo_read ON storage.objects;
CREATE POLICY gowitness_chat_photo_read ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'gowitness-chat-photos' AND public.gowitness_can_read_chat_photo(name)
  );

CREATE OR REPLACE FUNCTION public.gowitness_visible_chat_photos(p_chat_ids text[])
RETURNS TABLE (chat_id text, object_path text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.chat_id, p.object_path FROM gowitness_internal.chat_photos p
  JOIN public.chat_logs c ON c.id = p.chat_id
  WHERE auth.uid() IS NOT NULL AND cardinality(p_chat_ids) <= 100 AND p.chat_id = ANY(p_chat_ids)
    AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR public.gowitness_chat_in_my_team(c.id));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_write_chat_photo(
  details jsonb, p_event_id text, p_photo_changed boolean, p_photo_path text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  target_chat text := details->>'id';
  saved jsonb;
BEGIN
  IF p_photo_changed AND p_photo_path IS NOT NULL AND (auth.uid() IS NULL
    OR split_part(p_photo_path, '/', 1) <> auth.uid()::text
    OR p_photo_path !~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'
    OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'gowitness-chat-photos' AND o.name = p_photo_path)
  ) THEN
    RAISE EXCEPTION 'Chat photo upload unavailable' USING ERRCODE = '42501';
  END IF;

  -- Save the chat, event association, and attachment together. An acknowledged
  -- create retry leaves any later edit to the attachment intact.
  saved := public.gowitness_write_event_chat(details, p_event_id);
  IF p_photo_changed AND (details ? 'version' OR saved->>'created' = 'true') THEN
    IF p_photo_path IS NULL THEN
      DELETE FROM gowitness_internal.chat_photos p WHERE p.chat_id = target_chat;
    ELSE
      INSERT INTO gowitness_internal.chat_photos (chat_id, object_path) VALUES (target_chat, p_photo_path)
      ON CONFLICT (chat_id) DO UPDATE SET object_path = EXCLUDED.object_path;
    END IF;
  END IF;
  RETURN saved;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_can_read_chat_photo(text), public.gowitness_visible_chat_photos(text[]),
  public.gowitness_write_chat_photo(jsonb,text,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_can_read_chat_photo(text), public.gowitness_visible_chat_photos(text[]),
  public.gowitness_write_chat_photo(jsonb,text,boolean,text) TO authenticated;
COMMIT;
