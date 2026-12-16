-- Chat authors may be Auth IDs or preserved names for deleted accounts.
ALTER TABLE public.chat_logs
  DROP CONSTRAINT IF EXISTS chat_logs_author_id_fkey;

DROP FUNCTION IF EXISTS public.all_chat_logs_for_dashboard();
CREATE FUNCTION public.all_chat_logs_for_dashboard()
RETURNS TABLE(
  id TEXT, author_id TEXT, author_name TEXT, group_name TEXT, person_name TEXT,
  log_date DATE, chat_time TIME, chat_duration TEXT, evangelists TEXT[], progress INTEGER,
  heard_gospel_count INTEGER, professed_count INTEGER, notes TEXT, location TEXT,
  church TEXT, photo_url TEXT, created_at TIMESTAMPTZ
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT chat_logs.id, chat_logs.author_id,
    COALESCE(users.full_name, chat_logs.author_id, ''), groups.name,
    chat_logs.person_name, chat_logs.log_date, chat_logs.chat_time, chat_logs.chat_duration,
    chat_logs.evangelists, chat_logs.progress, chat_logs.heard_gospel_count,
    chat_logs.professed_count, chat_logs.notes, chat_logs.location, chat_logs.church,
    chat_logs.photo_url, chat_logs.created_at
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
  ORDER BY chat_logs.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.all_chat_logs_for_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.all_chat_logs_for_dashboard() TO authenticated;

NOTIFY pgrst, 'reload schema';
