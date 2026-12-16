BEGIN;

CREATE OR REPLACE FUNCTION public.dashboard_witness_chats()
RETURNS TABLE(
  id TEXT, author_id TEXT, author_name TEXT, group_name TEXT, person_name TEXT,
  log_date DATE, chat_time TIME, chat_duration TEXT, evangelists TEXT[], progress INTEGER, heard_gospel_count INTEGER,
  professed_count INTEGER, notes TEXT, location TEXT, church TEXT, photo_url TEXT,
  created_at TIMESTAMPTZ, team_timezone TEXT
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT chat_logs.id, chat_logs.author_id, COALESCE(users.full_name, chat_logs.author_id, ''), groups.name,
    chat_logs.person_name, chat_logs.log_date, chat_logs.chat_time, chat_logs.chat_duration,
    ARRAY(SELECT COALESCE((SELECT participant_user.full_name FROM public.users AS participant_user
      WHERE participant_user.auth_user_id = participant.value LIMIT 1), participant.value)
      FROM UNNEST(chat_logs.evangelists) WITH ORDINALITY AS participant(value, ordinal)
      ORDER BY participant.ordinal), chat_logs.progress, chat_logs.heard_gospel_count,
    chat_logs.professed_count, chat_logs.notes, chat_logs.location, chat_logs.church,
    chat_logs.photo_url, chat_logs.created_at, groups.timezone
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
    AND chat_logs.log_date BETWEEN (NOW() AT TIME ZONE groups.timezone)::date - 1
                               AND (NOW() AT TIME ZONE groups.timezone)::date
  ORDER BY chat_logs.log_date DESC, chat_logs.chat_time DESC, chat_logs.id
$$;
REVOKE ALL ON FUNCTION public.dashboard_witness_chats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dashboard_witness_chats() TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
