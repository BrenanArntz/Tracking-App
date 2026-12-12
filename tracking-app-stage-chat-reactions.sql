-- Apply only to tracking-app-dev. Reuse Brennan's reaction records.
BEGIN;
ALTER TABLE public.chat_reactions ENABLE ROW LEVEL SECURITY;

-- Preserve the Tracker's choices and allow the two additional GoWitness choices.
ALTER TABLE public.chat_reactions DROP CONSTRAINT IF EXISTS chat_reactions_emoji_check;
ALTER TABLE public.chat_reactions ADD CONSTRAINT chat_reactions_emoji_check
  CHECK (emoji IN ('Heart', 'Fire', 'Prayer', 'Wow', 'Thumbs up', 'Raised hands'));

CREATE OR REPLACE FUNCTION public.gowitness_chat_reactions(p_chat_ids text[])
RETURNS TABLE (chat_id text, emoji text, name text, mine boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.chat_id, r.emoji, u.full_name, r.user_id = public.current_profile_id()
  FROM public.chat_reactions r
  JOIN public.users u ON u.auth_user_id = r.user_id
  JOIN public.chat_logs c ON c.id = r.chat_id
  WHERE auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL
    AND cardinality(p_chat_ids) <= 100 AND c.id = ANY(p_chat_ids)
    AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR public.gowitness_chat_in_my_team(c.id))
  ORDER BY r.chat_id, r.emoji, u.full_name, r.user_id;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_set_chat_reaction(p_chat_id text, p_emoji text, p_active boolean)
RETURNS TABLE (chat_id text, emoji text, name text, mine boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.chat_logs c WHERE c.id = p_chat_id
      AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
        OR public.gowitness_chat_in_my_team(c.id))
      AND (p_active = false OR c.author_id IS DISTINCT FROM actor)
  ) THEN
    RAISE EXCEPTION 'Chat reaction access denied' USING ERRCODE = '42501';
  END IF;
  IF p_active IS NULL OR p_emoji IS NULL OR p_emoji NOT IN ('Heart','Fire','Prayer','Wow','Thumbs up','Raised hands') THEN
    RAISE EXCEPTION 'Invalid chat reaction' USING ERRCODE = '22023';
  END IF;
  IF p_active THEN
    INSERT INTO public.chat_reactions (chat_id, user_id, emoji)
    VALUES (p_chat_id, actor, p_emoji) ON CONFLICT ON CONSTRAINT chat_reactions_pkey DO NOTHING;
  ELSE
    DELETE FROM public.chat_reactions r WHERE r.chat_id = p_chat_id AND r.user_id = actor AND r.emoji = p_emoji;
  END IF;
  RETURN QUERY SELECT * FROM public.gowitness_chat_reactions(ARRAY[p_chat_id]);
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_chat_reactions(text[]), public.gowitness_set_chat_reaction(text,text,boolean)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_reactions(text[]), public.gowitness_set_chat_reaction(text,text,boolean)
  TO authenticated;
COMMIT;
