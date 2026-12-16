-- Supabase SQL schema for the evangelism tracker

CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  country TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_group_categories (
  group_id TEXT PRIMARY KEY REFERENCES groups(id) ON DELETE CASCADE,
  needgod_net BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  auth_user_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('member', 'admin', 'director', 'super_admin')) DEFAULT 'member',
  group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS profile JSONB NOT NULL DEFAULT '{}'::JSONB;

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS auth_user_id TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'id'
  ) THEN
    UPDATE public.users AS profile
    SET auth_user_id = account.id::TEXT
    FROM auth.users AS account
    WHERE (profile.auth_user_id IS NULL OR BTRIM(profile.auth_user_id) = '')
      AND LOWER(account.email) = LOWER(profile.email);

    IF EXISTS (
      SELECT 1 FROM public.users
      WHERE auth_user_id IS NULL OR BTRIM(auth_user_id) = ''
    ) THEN
      RAISE EXCEPTION 'Cannot migrate users.id: every profile must be linked to a Supabase Auth user. Link or remove unlinked profiles and rerun supabase-schema.sql.';
    END IF;

    IF EXISTS (
      SELECT auth_user_id
      FROM public.users
      GROUP BY auth_user_id
      HAVING COUNT(*) > 1
    ) THEN
      RAISE EXCEPTION 'Cannot migrate users.id: duplicate auth_user_id values exist in public.users.';
    END IF;

    EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id_migration_key ON public.users(auth_user_id)';
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS chat_logs (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id TEXT,
  person_name TEXT NOT NULL,
  log_date DATE NOT NULL,
  chat_time TIME,
  chat_duration TEXT,
  evangelists TEXT[] NOT NULL DEFAULT '{}',
  progress INTEGER NOT NULL DEFAULT 0,
  heard_gospel_count INTEGER NOT NULL DEFAULT 0,
  professed_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  location TEXT DEFAULT '',
  church TEXT DEFAULT '',
  photo_url TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.chat_logs ADD COLUMN IF NOT EXISTS chat_time TIME;
ALTER TABLE public.chat_logs ADD COLUMN IF NOT EXISTS chat_duration TEXT;

UPDATE public.chat_logs AS chat
SET evangelists = ARRAY(
  SELECT COALESCE(
    (
      SELECT CASE
        WHEN COUNT(*) FILTER (
          WHERE users.group_id = chat.group_id
            OR (chat.group_id = 'system' AND users.group_id IS NULL)
        ) = 1
        THEN MIN(users.auth_user_id) FILTER (
          WHERE users.group_id = chat.group_id
            OR (chat.group_id = 'system' AND users.group_id IS NULL)
        )
        WHEN COUNT(*) = 1 THEN MIN(users.auth_user_id)
      END
      FROM public.users AS users
      WHERE users.auth_user_id IS NOT NULL
        AND LOWER(BTRIM(users.full_name)) = LOWER(BTRIM(participant.value))
    ),
    participant.value
  )
  FROM UNNEST(chat.evangelists) WITH ORDINALITY AS participant(value, ordinal)
  ORDER BY participant.ordinal
)
WHERE EXISTS (
  SELECT 1
  FROM UNNEST(chat.evangelists) AS participant(value)
  JOIN public.users AS users
    ON users.auth_user_id IS NOT NULL
    AND LOWER(BTRIM(users.full_name)) = LOWER(BTRIM(participant.value))
);

CREATE TABLE IF NOT EXISTS chat_reactions (
  chat_id TEXT NOT NULL REFERENCES chat_logs(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(auth_user_id) ON DELETE CASCADE,
  emoji TEXT NOT NULL CHECK (emoji IN ('Heart', 'Fire', 'Prayer', 'Wow')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (chat_id, user_id, emoji)
);

CREATE TABLE IF NOT EXISTS achievement_reactions (
  achievement_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(auth_user_id) ON DELETE CASCADE,
  emoji TEXT NOT NULL CHECK (emoji IN ('👍', '❤️', '🙌', '🔥', '🙏')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (achievement_id, user_id, emoji)
);

CREATE TABLE IF NOT EXISTS team_photos (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(auth_user_id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  photo_url TEXT NOT NULL,
  photo_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_datetime TIMESTAMPTZ NOT NULL,
  event_timezone TEXT NOT NULL DEFAULT 'UTC',
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  location TEXT NOT NULL,
  address TEXT DEFAULT '',
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  organizer_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add the expanded event details to existing installations without replacing
-- event data. The UI keeps a compatibility fallback until this is applied.
ALTER TABLE events ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS organizer_name TEXT;

CREATE TABLE IF NOT EXISTS event_rsvps (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(auth_user_id) ON DELETE CASCADE,
  response TEXT NOT NULL CHECK (response IN ('going', 'maybe', 'not_going')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  default_key TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE resources ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE resources ADD COLUMN IF NOT EXISTS default_key TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE groups ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_logs ADD COLUMN IF NOT EXISTS location TEXT DEFAULT '';
ALTER TABLE chat_logs ADD COLUMN IF NOT EXISTS church TEXT DEFAULT '';
ALTER TABLE team_photos ADD COLUMN IF NOT EXISTS photo_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE team_photos ADD COLUMN IF NOT EXISTS note TEXT DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS event_timezone TEXT;

UPDATE events
SET event_timezone = groups.timezone
FROM groups
WHERE events.group_id = groups.id
  AND events.event_timezone IS NULL;

ALTER TABLE events ALTER COLUMN event_timezone SET DEFAULT 'UTC';
ALTER TABLE events ALTER COLUMN event_timezone SET NOT NULL;

DO $$
DECLARE
  user_constraint RECORD;
  primary_key_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'id'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS users_select_for_group ON public.users';
    EXECUTE 'DROP POLICY IF EXISTS users_update_for_owner_or_leader ON public.users';

    FOR user_constraint IN
      SELECT constraint_row.conname, constraint_row.conrelid::REGCLASS AS table_name
      FROM pg_constraint AS constraint_row
      WHERE constraint_row.contype = 'f'
        AND constraint_row.confrelid = 'public.users'::REGCLASS
        AND constraint_row.conrelid IN (
          'public.chat_logs'::REGCLASS,
          'public.chat_reactions'::REGCLASS,
          'public.team_photos'::REGCLASS,
          'public.event_rsvps'::REGCLASS
        )
    LOOP
      EXECUTE FORMAT(
        'ALTER TABLE %s DROP CONSTRAINT %I',
        user_constraint.table_name,
        user_constraint.conname
      );
    END LOOP;

    UPDATE public.chat_logs AS chat
    SET author_id = profile.auth_user_id
    FROM public.users AS profile
    WHERE chat.author_id = profile.id;

    UPDATE public.chat_reactions AS reaction
    SET user_id = profile.auth_user_id
    FROM public.users AS profile
    WHERE reaction.user_id = profile.id;

    UPDATE public.team_photos AS photo
    SET author_id = profile.auth_user_id
    FROM public.users AS profile
    WHERE photo.author_id = profile.id;

    UPDATE public.event_rsvps AS rsvp
    SET user_id = profile.auth_user_id
    FROM public.users AS profile
    WHERE rsvp.user_id = profile.id;

    SELECT conname INTO primary_key_name
    FROM pg_constraint
    WHERE conrelid = 'public.users'::REGCLASS
      AND contype = 'p';

    IF primary_key_name IS NOT NULL THEN
      EXECUTE FORMAT('ALTER TABLE public.users DROP CONSTRAINT %I', primary_key_name);
    END IF;

    EXECUTE 'ALTER TABLE public.users DROP COLUMN id';
    EXECUTE 'ALTER TABLE public.users ALTER COLUMN auth_user_id SET NOT NULL';
    EXECUTE 'DROP INDEX IF EXISTS public.users_auth_user_id_migration_key';
    EXECUTE 'ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (auth_user_id)';
  END IF;

  EXECUTE 'ALTER TABLE public.chat_logs DROP CONSTRAINT IF EXISTS chat_logs_author_id_fkey';

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.chat_reactions'::REGCLASS AND conname = 'chat_reactions_user_id_fkey'
  ) THEN
    EXECUTE 'ALTER TABLE public.chat_reactions ADD CONSTRAINT chat_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.team_photos'::REGCLASS AND conname = 'team_photos_author_id_fkey'
  ) THEN
    EXECUTE 'ALTER TABLE public.team_photos ADD CONSTRAINT team_photos_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.event_rsvps'::REGCLASS AND conname = 'event_rsvps_user_id_fkey'
  ) THEN
    EXECUTE 'ALTER TABLE public.event_rsvps ADD CONSTRAINT event_rsvps_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE';
  END IF;
END;
$$;

-- RLS policies for authenticated users and group-scoped application access.
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_group_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievement_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_photos ENABLE ROW LEVEL SECURITY;

-- These helpers avoid recursive RLS checks when policies need the current profile.
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT auth_user_id
  FROM public.users
  WHERE auth_user_id = auth.uid()::TEXT
     OR LOWER(email) = LOWER((auth.jwt() ->> 'email'))
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.current_profile_role()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT role FROM public.users WHERE auth_user_id = public.current_profile_id()
$$;

CREATE OR REPLACE FUNCTION public.current_profile_group_id()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT group_id FROM public.users WHERE auth_user_id = public.current_profile_id()
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT public.current_profile_role() = 'super_admin'
$$;

CREATE OR REPLACE FUNCTION public.is_group_leader(target_group_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT public.is_super_admin()
      OR (public.current_profile_group_id() = target_group_id
          AND public.current_profile_role() IN ('director', 'admin'))
$$;

CREATE OR REPLACE FUNCTION public.can_react_to_chat(p_chat_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_logs AS chat
    WHERE auth.uid() IS NOT NULL
      AND chat.id = p_chat_id
      AND (
        public.is_super_admin()
        OR chat.group_id = public.current_profile_group_id()
        OR (
          chat.created_at >= NOW() - INTERVAL '24 hours'
          AND chat.created_at <= NOW()
        )
      )
  )
$$;

REVOKE ALL ON FUNCTION public.can_react_to_chat(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_react_to_chat(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.chat_reaction_users(
  p_chat_id TEXT,
  p_emoji TEXT
)
RETURNS TABLE(full_name TEXT)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT reactor.full_name
  FROM public.chat_reactions AS reaction
  JOIN public.users AS reactor ON reactor.auth_user_id = reaction.user_id
  WHERE auth.uid() IS NOT NULL
    AND public.can_react_to_chat(p_chat_id)
    AND reaction.chat_id = p_chat_id
    AND reaction.emoji = p_emoji
  ORDER BY reactor.full_name
$$;

REVOKE ALL ON FUNCTION public.chat_reaction_users(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_reaction_users(TEXT, TEXT) TO authenticated;

DROP POLICY IF EXISTS chat_reactions_select_for_visible_chats ON chat_reactions;
CREATE POLICY chat_reactions_select_for_visible_chats ON chat_reactions
  FOR SELECT TO authenticated
  USING (public.can_react_to_chat(chat_id));

DROP POLICY IF EXISTS chat_reactions_insert_for_visible_chats ON chat_reactions;
CREATE POLICY chat_reactions_insert_for_visible_chats ON chat_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = public.current_profile_id()
    AND public.can_react_to_chat(chat_id)
  );

DROP POLICY IF EXISTS chat_reactions_delete_own_for_visible_chats ON chat_reactions;
CREATE POLICY chat_reactions_delete_own_for_visible_chats ON chat_reactions
  FOR DELETE TO authenticated
  USING (
    user_id = public.current_profile_id()
    AND public.can_react_to_chat(chat_id)
  );

REVOKE ALL ON public.chat_reactions FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.chat_reactions TO authenticated;

DROP POLICY IF EXISTS achievement_reactions_select_signed_in ON achievement_reactions;
CREATE POLICY achievement_reactions_select_signed_in ON achievement_reactions
  FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS achievement_reactions_insert_own ON achievement_reactions;
CREATE POLICY achievement_reactions_insert_own ON achievement_reactions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_profile_id());

DROP POLICY IF EXISTS achievement_reactions_delete_own ON achievement_reactions;
CREATE POLICY achievement_reactions_delete_own ON achievement_reactions
  FOR DELETE TO authenticated
  USING (user_id = public.current_profile_id());

REVOKE ALL ON public.achievement_reactions FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.achievement_reactions TO authenticated;

DROP POLICY IF EXISTS team_photos_select_for_group ON team_photos;
CREATE POLICY team_photos_select_for_group ON team_photos
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin() OR group_id = public.current_profile_group_id()
  );

DROP POLICY IF EXISTS team_photos_insert_for_owner_or_leader ON team_photos;
CREATE POLICY team_photos_insert_for_owner_or_leader ON team_photos
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_group_leader(group_id) OR group_id = public.current_profile_group_id())
    AND (public.is_group_leader(group_id) OR author_id = public.current_profile_id())
  );

DROP POLICY IF EXISTS team_photos_update_for_owner_or_leader ON team_photos;
CREATE POLICY team_photos_update_for_owner_or_leader ON team_photos
  FOR UPDATE TO authenticated
  USING (public.is_group_leader(group_id) OR author_id = public.current_profile_id())
  WITH CHECK (public.is_group_leader(group_id) OR author_id = public.current_profile_id());

DROP POLICY IF EXISTS team_photos_delete_for_owner_or_leader ON team_photos;
CREATE POLICY team_photos_delete_for_owner_or_leader ON team_photos
  FOR DELETE TO authenticated
  USING (public.is_group_leader(group_id) OR author_id = public.current_profile_id());

DROP POLICY IF EXISTS groups_select_for_member ON groups;
CREATE POLICY groups_select_for_member ON groups
  FOR SELECT TO authenticated
  USING (public.is_super_admin() OR id = public.current_profile_group_id());

DROP POLICY IF EXISTS groups_insert_for_leader ON groups;
CREATE POLICY groups_insert_for_leader ON groups
  FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS groups_update_for_leader ON groups;
CREATE POLICY groups_update_for_leader ON groups
  FOR UPDATE TO authenticated
  USING (public.is_group_leader(id))
  WITH CHECK (public.is_group_leader(id));

DROP POLICY IF EXISTS groups_delete_for_super_admin ON groups;
CREATE POLICY groups_delete_for_super_admin ON groups
  FOR DELETE TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS admin_group_categories_select_for_super_admin ON admin_group_categories;
CREATE POLICY admin_group_categories_select_for_super_admin ON admin_group_categories
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS admin_group_categories_insert_for_super_admin ON admin_group_categories;
CREATE POLICY admin_group_categories_insert_for_super_admin ON admin_group_categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS admin_group_categories_update_for_super_admin ON admin_group_categories;
CREATE POLICY admin_group_categories_update_for_super_admin ON admin_group_categories
  FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS admin_group_categories_delete_for_super_admin ON admin_group_categories;
CREATE POLICY admin_group_categories_delete_for_super_admin ON admin_group_categories
  FOR DELETE TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS users_select_for_group ON users;
CREATE POLICY users_select_for_group ON users
  FOR SELECT TO authenticated
  USING (
    auth_user_id = public.current_profile_id()
    OR public.is_group_leader(group_id)
    OR (group_id IS NOT NULL AND group_id = public.current_profile_group_id())
  );

DROP POLICY IF EXISTS users_insert_for_leader ON users;
CREATE POLICY users_insert_for_leader ON users
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_leader(group_id));

DROP POLICY IF EXISTS users_update_for_owner_or_leader ON users;
CREATE POLICY users_update_for_owner_or_leader ON users
  FOR UPDATE TO authenticated
  USING (auth_user_id = public.current_profile_id() OR public.is_group_leader(group_id))
  WITH CHECK (
    public.is_super_admin()
    OR (
      auth_user_id = public.current_profile_id()
      AND group_id IS NOT DISTINCT FROM public.current_profile_group_id()
      AND role IS NOT DISTINCT FROM public.current_profile_role()
    )
    OR public.is_group_leader(group_id)
  );

DROP POLICY IF EXISTS users_delete_for_leader ON users;
CREATE POLICY users_delete_for_leader ON users
  FOR DELETE TO authenticated
  USING (public.is_group_leader(group_id));

DROP POLICY IF EXISTS chat_logs_select_for_group ON chat_logs;
CREATE POLICY chat_logs_select_for_group ON chat_logs
  FOR SELECT TO authenticated
  USING (public.is_super_admin() OR group_id = public.current_profile_group_id());

DROP FUNCTION IF EXISTS public.recent_group_witness_activity();
CREATE FUNCTION public.recent_group_witness_activity()
RETURNS TABLE(
  participants TEXT[],
  group_name TEXT,
  country TEXT,
  chat_count BIGINT,
  chat_ids TEXT[]
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  WITH recent_chats AS (
    SELECT
      chat_logs.id,
      chat_logs.group_id,
      groups.name AS group_name,
      groups.country,
      CASE
        WHEN COALESCE(cardinality(chat_logs.evangelists), 0) = 0
          THEN ARRAY[COALESCE(users.auth_user_id, users.full_name, 'Unknown')]
        ELSE chat_logs.evangelists
      END AS evangelists
    FROM public.chat_logs AS chat_logs
    LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
    JOIN public.groups AS groups ON groups.id = chat_logs.group_id
    WHERE auth.uid() IS NOT NULL
      AND chat_logs.created_at >= NOW() - INTERVAL '24 hours'
      AND chat_logs.created_at <= NOW()
  ),
  chats_with_teams AS (
    SELECT
      recent_chats.id,
      recent_chats.group_id,
      recent_chats.group_name,
      recent_chats.country,
      teams.participant_keys,
      teams.participants
    FROM recent_chats
    CROSS JOIN LATERAL (
      SELECT
        ARRAY_AGG(team.person_key ORDER BY team.person_key) AS participant_keys,
        ARRAY_AGG(team.person_name ORDER BY team.person_key) AS participants
      FROM (
        SELECT
          LOWER(BTRIM(participant.value)) AS person_key,
          MIN(BTRIM(COALESCE(user_profile.full_name, participant.value))) AS person_name
        FROM UNNEST(recent_chats.evangelists) AS participant(value)
        LEFT JOIN LATERAL (
          SELECT users.full_name
          FROM public.users AS users
          WHERE users.auth_user_id = participant.value
          LIMIT 1
        ) AS user_profile ON TRUE
        WHERE BTRIM(participant.value) <> ''
        GROUP BY LOWER(BTRIM(participant.value))
      ) AS team
    ) AS teams
  )
  SELECT
    chats_with_teams.participants,
    chats_with_teams.group_name,
    chats_with_teams.country,
    COUNT(*)::BIGINT,
    ARRAY_AGG(chats_with_teams.id ORDER BY chats_with_teams.id)
  FROM chats_with_teams
  WHERE auth.uid() IS NOT NULL
    AND cardinality(chats_with_teams.participants) > 0
  GROUP BY
    chats_with_teams.participant_keys,
    chats_with_teams.participants,
    chats_with_teams.group_id,
    chats_with_teams.group_name,
    chats_with_teams.country
$$;

REVOKE ALL ON FUNCTION public.recent_group_witness_activity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recent_group_witness_activity() TO authenticated;

DROP FUNCTION IF EXISTS public.recent_group_witness_activity_window(INTEGER, INTEGER);
CREATE FUNCTION public.recent_group_witness_activity_window(
  p_start_hours INTEGER,
  p_end_hours INTEGER
)
RETURNS TABLE(
  participants TEXT[],
  group_name TEXT,
  country TEXT,
  chat_count BIGINT,
  chat_ids TEXT[]
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  WITH recent_chats AS (
    SELECT chat_logs.id, chat_logs.group_id, groups.name AS group_name, groups.country,
      CASE WHEN COALESCE(cardinality(chat_logs.evangelists), 0) = 0
        THEN ARRAY[COALESCE(users.auth_user_id, users.full_name, 'Unknown')]
        ELSE chat_logs.evangelists END AS evangelists
    FROM public.chat_logs AS chat_logs
    LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
    JOIN public.groups AS groups ON groups.id = chat_logs.group_id
    WHERE auth.uid() IS NOT NULL
      AND chat_logs.created_at >= NOW() - (p_end_hours || ' hours')::INTERVAL
      AND chat_logs.created_at < NOW() - (p_start_hours || ' hours')::INTERVAL
  ), chats_with_teams AS (
    SELECT recent_chats.id, recent_chats.group_id, recent_chats.group_name, recent_chats.country,
      teams.participant_keys, teams.participants
    FROM recent_chats CROSS JOIN LATERAL (
      SELECT ARRAY_AGG(team.person_key ORDER BY team.person_key) AS participant_keys,
        ARRAY_AGG(team.person_name ORDER BY team.person_key) AS participants
      FROM (
        SELECT LOWER(BTRIM(participant.value)) AS person_key,
          MIN(BTRIM(COALESCE(user_profile.full_name, participant.value))) AS person_name
        FROM UNNEST(recent_chats.evangelists) AS participant(value)
        LEFT JOIN LATERAL (
          SELECT users.full_name FROM public.users AS users
          WHERE users.auth_user_id = participant.value LIMIT 1
        ) AS user_profile ON TRUE
        WHERE BTRIM(participant.value) <> ''
        GROUP BY LOWER(BTRIM(participant.value))
      ) AS team
    ) AS teams
  )
  SELECT participants, group_name, country, COUNT(*)::BIGINT, ARRAY_AGG(id ORDER BY id)
  FROM chats_with_teams
  WHERE cardinality(participants) > 0
  GROUP BY participant_keys, participants, group_id, group_name, country
$$;
REVOKE ALL ON FUNCTION public.recent_group_witness_activity_window(INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recent_group_witness_activity_window(INTEGER, INTEGER) TO authenticated;

DROP FUNCTION IF EXISTS public.recent_group_witness_chats(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.recent_group_witness_chats(TEXT[]);
CREATE FUNCTION public.recent_group_witness_chats(
  p_chat_ids TEXT[]
)
RETURNS TABLE(
  id TEXT,
  author_id TEXT,
  author_name TEXT,
  group_name TEXT,
  person_name TEXT,
  log_date DATE,
  chat_time TIME,
  chat_duration TEXT,
  evangelists TEXT[],
  progress INTEGER,
  heard_gospel_count INTEGER,
  professed_count INTEGER,
  notes TEXT,
  location TEXT,
  church TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT
    chat_logs.id,
    chat_logs.author_id,
    COALESCE(users.full_name, chat_logs.author_id, ''),
    groups.name,
    chat_logs.person_name,
    chat_logs.log_date,
    chat_logs.chat_time,
    chat_logs.chat_duration,
    ARRAY(
      SELECT COALESCE(
        (
          SELECT participant_user.full_name
          FROM public.users AS participant_user
          WHERE participant_user.auth_user_id = participant.value
          LIMIT 1
        ),
        participant.value
      )
      FROM UNNEST(chat_logs.evangelists) WITH ORDINALITY AS participant(value, ordinal)
      ORDER BY participant.ordinal
    ),
    chat_logs.progress,
    chat_logs.heard_gospel_count,
    chat_logs.professed_count,
    chat_logs.notes,
    chat_logs.location,
    chat_logs.church,
    chat_logs.photo_url,
    chat_logs.created_at
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
    AND chat_logs.id = ANY(p_chat_ids)
    AND chat_logs.created_at >= NOW() - INTERVAL '24 hours'
    AND chat_logs.created_at <= NOW()
  ORDER BY chat_logs.created_at DESC
$$;

REVOKE ALL ON FUNCTION public.recent_group_witness_chats(TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recent_group_witness_chats(TEXT[]) TO authenticated;

DROP FUNCTION IF EXISTS public.recent_group_witness_chats_window(TEXT[], INTEGER, INTEGER);
CREATE FUNCTION public.recent_group_witness_chats_window(
  p_chat_ids TEXT[], p_start_hours INTEGER, p_end_hours INTEGER
)
RETURNS TABLE(
  id TEXT, author_id TEXT, author_name TEXT, group_name TEXT, person_name TEXT,
  log_date DATE, chat_time TIME, chat_duration TEXT, evangelists TEXT[], progress INTEGER, heard_gospel_count INTEGER,
  professed_count INTEGER, notes TEXT, location TEXT, church TEXT, photo_url TEXT,
  created_at TIMESTAMPTZ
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
    chat_logs.photo_url, chat_logs.created_at
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL AND chat_logs.id = ANY(p_chat_ids)
    AND chat_logs.created_at >= NOW() - (p_end_hours || ' hours')::INTERVAL
    AND chat_logs.created_at < NOW() - (p_start_hours || ' hours')::INTERVAL
  ORDER BY chat_logs.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.recent_group_witness_chats_window(TEXT[], INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recent_group_witness_chats_window(TEXT[], INTEGER, INTEGER) TO authenticated;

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

DROP FUNCTION IF EXISTS public.chat_calendar_activity();
CREATE FUNCTION public.chat_calendar_activity()
RETURNS TABLE(chat_date DATE, group_name TEXT, author_id TEXT, evangelists TEXT[])
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT chat_logs.log_date, groups.name, chat_logs.author_id, chat_logs.evangelists
  FROM public.chat_logs AS chat_logs
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
  ORDER BY chat_logs.log_date DESC
$$;
REVOKE ALL ON FUNCTION public.chat_calendar_activity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_calendar_activity() TO authenticated;

DROP FUNCTION IF EXISTS public.all_chat_logs_for_dashboard();
CREATE FUNCTION public.all_chat_logs_for_dashboard()
RETURNS TABLE(
  id TEXT, author_id TEXT, author_name TEXT, group_name TEXT, person_name TEXT,
  log_date DATE, chat_time TIME, chat_duration TEXT, evangelists TEXT[], progress INTEGER, heard_gospel_count INTEGER,
  professed_count INTEGER, notes TEXT, location TEXT, church TEXT, photo_url TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT chat_logs.id, chat_logs.author_id, COALESCE(users.full_name, chat_logs.author_id, ''), groups.name,
    chat_logs.person_name, chat_logs.log_date, chat_logs.chat_time, chat_logs.chat_duration,
    chat_logs.evangelists, chat_logs.progress,
    chat_logs.heard_gospel_count, chat_logs.professed_count, chat_logs.notes,
    chat_logs.location, chat_logs.church, chat_logs.photo_url, chat_logs.created_at
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
  ORDER BY chat_logs.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.all_chat_logs_for_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.all_chat_logs_for_dashboard() TO authenticated;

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

DROP POLICY IF EXISTS chat_logs_insert_for_group ON chat_logs;
CREATE POLICY chat_logs_insert_for_group ON chat_logs
  FOR INSERT TO authenticated
  WITH CHECK (group_id = public.current_profile_group_id() AND author_id = public.current_profile_id());

DROP POLICY IF EXISTS chat_logs_update_for_owner_or_leader ON chat_logs;
CREATE POLICY chat_logs_update_for_owner_or_leader ON chat_logs
  FOR UPDATE TO authenticated
  USING (author_id = public.current_profile_id() OR public.is_group_leader(group_id))
  WITH CHECK (author_id = public.current_profile_id() OR public.is_group_leader(group_id));

DROP POLICY IF EXISTS chat_logs_delete_for_owner_or_leader ON chat_logs;
CREATE POLICY chat_logs_delete_for_owner_or_leader ON chat_logs
  FOR DELETE TO authenticated
  USING (author_id = public.current_profile_id() OR public.is_group_leader(group_id));

-- Attribute new events to the signed-in organizer and keep that name when a
-- different leader edits the event. Older events may have no recorded name.
CREATE OR REPLACE FUNCTION public.preserve_event_organizer()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.organizer_name := OLD.organizer_name;
    ELSE
      SELECT full_name INTO NEW.organizer_name
      FROM public.users
      WHERE auth_user_id = public.current_profile_id();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS events_preserve_organizer ON public.events;
CREATE TRIGGER events_preserve_organizer
BEFORE INSERT OR UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.preserve_event_organizer();

DROP POLICY IF EXISTS events_select_for_group ON events;
CREATE POLICY events_select_for_group ON events
  FOR SELECT TO authenticated
  USING (public.is_super_admin() OR group_id = public.current_profile_group_id());

DROP POLICY IF EXISTS events_insert_for_leader ON events;
CREATE POLICY events_insert_for_leader ON events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_leader(group_id));

DROP POLICY IF EXISTS events_update_for_leader ON events;
CREATE POLICY events_update_for_leader ON events
  FOR UPDATE TO authenticated
  USING (public.is_group_leader(group_id))
  WITH CHECK (public.is_group_leader(group_id));

DROP POLICY IF EXISTS events_delete_for_leader ON events;
CREATE POLICY events_delete_for_leader ON events
  FOR DELETE TO authenticated
  USING (public.is_group_leader(group_id));

DROP POLICY IF EXISTS event_rsvps_select_for_group ON event_rsvps;
CREATE POLICY event_rsvps_select_for_group ON event_rsvps
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.events
    WHERE events.id = event_rsvps.event_id
      AND (public.is_super_admin() OR events.group_id = public.current_profile_group_id())
  ));

DROP POLICY IF EXISTS event_rsvps_insert_for_member ON event_rsvps;
CREATE POLICY event_rsvps_insert_for_member ON event_rsvps
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = public.current_profile_id()
    AND EXISTS (SELECT 1 FROM public.events WHERE events.id = event_rsvps.event_id AND events.group_id = public.current_profile_group_id())
  );

DROP POLICY IF EXISTS event_rsvps_update_for_member ON event_rsvps;
CREATE POLICY event_rsvps_update_for_member ON event_rsvps
  FOR UPDATE TO authenticated
  USING (user_id = public.current_profile_id())
  WITH CHECK (user_id = public.current_profile_id());

DROP POLICY IF EXISTS event_rsvps_delete_for_member ON event_rsvps;
CREATE POLICY event_rsvps_delete_for_member ON event_rsvps
  FOR DELETE TO authenticated
  USING (user_id = public.current_profile_id());

DROP POLICY IF EXISTS resources_select_for_group ON resources;
CREATE POLICY resources_select_for_group ON resources
  FOR SELECT TO authenticated
  USING (public.is_super_admin() OR group_id = public.current_profile_group_id());

DROP POLICY IF EXISTS resources_insert_for_leader ON resources;
CREATE POLICY resources_insert_for_leader ON resources
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_leader(group_id));

DROP POLICY IF EXISTS resources_update_for_leader ON resources;
CREATE POLICY resources_update_for_leader ON resources
  FOR UPDATE TO authenticated
  USING (public.is_group_leader(group_id))
  WITH CHECK (public.is_group_leader(group_id));

DROP POLICY IF EXISTS resources_delete_for_leader ON resources;
CREATE POLICY resources_delete_for_leader ON resources
  FOR DELETE TO authenticated
  USING (public.is_group_leader(group_id));

-- Storage RLS policies for public buckets (team_photos and chat_photos)
DROP POLICY IF EXISTS "Public storage read for team_photos" ON storage.objects;
CREATE POLICY "Public storage read for team_photos" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'team_photos');

DROP POLICY IF EXISTS "Authenticated upload for team_photos" ON storage.objects;
CREATE POLICY "Authenticated upload for team_photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'team_photos');

DROP POLICY IF EXISTS "Public storage read for chat_photos" ON storage.objects;
CREATE POLICY "Public storage read for chat_photos" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'chat_photos');

DROP POLICY IF EXISTS "Authenticated upload for chat_photos" ON storage.objects;
CREATE POLICY "Authenticated upload for chat_photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'chat_photos');

-- You can add initial users and sample logs after you create your Supabase project and auth setup.

DROP FUNCTION IF EXISTS public.admin_user_login_status();
DROP FUNCTION IF EXISTS public.admin_user_setup_status();

CREATE FUNCTION public.admin_user_setup_status()
RETURNS TABLE(auth_user_id TEXT, account_is_setup BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
BEGIN
  IF COALESCE(public.current_profile_role(), '') NOT IN ('super_admin', 'director', 'admin') THEN
    RAISE EXCEPTION 'Only system admins, directors, and admins can view account setup status.';
  END IF;

  RETURN QUERY
  SELECT
    app_user.auth_user_id,
    auth_user.last_sign_in_at IS NOT NULL
      AND DATE_TRUNC('second', auth_user.last_sign_in_at)
        <> DATE_TRUNC('second', auth_user.created_at)
  FROM public.users AS app_user
  LEFT JOIN LATERAL (
    SELECT account.last_sign_in_at, account.created_at
    FROM auth.users AS account
    WHERE account.id::TEXT = app_user.auth_user_id
      OR LOWER(account.email) = LOWER(app_user.email)
    ORDER BY (account.id::TEXT = app_user.auth_user_id) DESC
    LIMIT 1
  ) AS auth_user ON TRUE
  WHERE public.is_super_admin()
     OR app_user.group_id = public.current_profile_group_id();
END;
$$;

REVOKE ALL ON FUNCTION public.admin_user_setup_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_user_setup_status() TO authenticated;

-- Optional, author-only city records. Keep GPS data out of shared chat feeds.
CREATE TABLE IF NOT EXISTS public.chat_localities (
  chat_id text PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('device', 'event')),
  geoname_id integer NOT NULL CHECK (geoname_id > 0),
  city text NOT NULL CHECK (length(trim(city)) BETWEEN 1 AND 120),
  region text NOT NULL CHECK (length(region) <= 16),
  country text NOT NULL CHECK (length(country) = 2)
);
ALTER TABLE public.chat_localities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_localities FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.chat_localities TO authenticated;

DROP POLICY IF EXISTS read_own_chat_locality ON public.chat_localities;
CREATE POLICY read_own_chat_locality ON public.chat_localities
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.chat_logs c
    WHERE c.id = chat_localities.chat_id AND c.author_id = auth.uid()::text
  ));
DROP POLICY IF EXISTS insert_own_chat_locality ON public.chat_localities;
CREATE POLICY insert_own_chat_locality ON public.chat_localities
  FOR INSERT TO authenticated WITH CHECK (EXISTS (
    SELECT 1 FROM public.chat_logs c
    WHERE c.id = chat_localities.chat_id AND c.author_id = auth.uid()::text
  ));
