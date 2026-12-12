-- Apply to tracking-app-dev before enabling the app-wide feed.
BEGIN;
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS gowitness_description text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS gowitness_internal.team_memberships (
  account_id text REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  team_id text REFERENCES public.groups(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  role text NOT NULL CHECK (role IN ('member','admin','director','super_admin')),
  is_primary boolean NOT NULL DEFAULT false,
  PRIMARY KEY (account_id, team_id)
);
ALTER TABLE gowitness_internal.team_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.team_memberships FROM PUBLIC, anon, authenticated;
CREATE UNIQUE INDEX IF NOT EXISTS gowitness_one_primary_team
  ON gowitness_internal.team_memberships (account_id) WHERE is_primary;
CREATE INDEX IF NOT EXISTS gowitness_team_roster_idx ON gowitness_internal.team_memberships (team_id, account_id);

INSERT INTO gowitness_internal.team_memberships (account_id, team_id, joined_at, role, is_primary)
SELECT u.auth_user_id, u.group_id, coalesce(u.created_at, now()), u.role, true
FROM public.users u WHERE u.group_id IS NOT NULL
ON CONFLICT (account_id, team_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.gowitness_primary_team_id()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.team_id FROM gowitness_internal.team_memberships m
  WHERE auth.uid() IS NOT NULL AND m.account_id = public.current_profile_id()
  ORDER BY m.is_primary DESC, m.joined_at, m.team_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_my_team_role(p_team text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.role FROM gowitness_internal.team_memberships m
  WHERE auth.uid() IS NOT NULL AND m.account_id = public.current_profile_id() AND m.team_id = p_team;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_my_teams()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'description', g.gowitness_description, 'role', m.role,
    'primary', m.team_id = public.gowitness_primary_team_id(),
    'members', (SELECT count(*) FROM gowitness_internal.team_memberships roster WHERE roster.team_id = m.team_id))
    ORDER BY m.is_primary DESC, m.joined_at, g.id), '[]')
  FROM gowitness_internal.team_memberships m JOIN public.groups g ON g.id = m.team_id
  WHERE auth.uid() IS NOT NULL AND m.account_id = public.current_profile_id();
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.add_team_membership(actor text, team text, member_role text)
RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF (SELECT count(*) FROM gowitness_internal.team_memberships m WHERE m.account_id = actor) >= 5 THEN
    RAISE EXCEPTION 'Team limit reached' USING ERRCODE = 'PT409';
  END IF;
  INSERT INTO gowitness_internal.team_memberships (account_id, team_id, role, is_primary)
  VALUES (actor, team, member_role,
    NOT EXISTS (SELECT 1 FROM gowitness_internal.team_memberships m WHERE m.account_id = actor))
  ON CONFLICT (account_id, team_id) DO NOTHING;
  -- Keep the Tracker's home group available for accounts without one.
  UPDATE public.users SET group_id = team, role = CASE WHEN role = 'super_admin' THEN role ELSE member_role END
  WHERE auth_user_id = actor AND group_id IS NULL;
END;
$$;
REVOKE ALL ON FUNCTION gowitness_internal.add_team_membership(text,text,text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.gowitness_create_team(p_name text, p_description text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  created_team text := gen_random_uuid()::text;
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501'; END IF;
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 80 OR length(coalesce(p_description,'')) > 300 THEN
    RAISE EXCEPTION 'Invalid team name' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.users WHERE auth_user_id = actor FOR UPDATE;
  INSERT INTO public.groups (id,name,gowitness_description) VALUES (created_team,btrim(p_name),coalesce(btrim(p_description),''));
  PERFORM gowitness_internal.add_team_membership(actor, created_team, 'director');
  RETURN created_team;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_set_primary_team(p_team text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  PERFORM 1 FROM public.users WHERE auth_user_id = actor FOR UPDATE;
  IF auth.uid() IS NULL OR public.gowitness_my_team_role(p_team) IS NULL THEN
    RAISE EXCEPTION 'Choose a team you belong to' USING ERRCODE = '42501';
  END IF;
  UPDATE gowitness_internal.team_memberships SET is_primary = false WHERE account_id = actor AND is_primary;
  UPDATE gowitness_internal.team_memberships SET is_primary = true WHERE account_id = actor AND team_id = p_team;
END;
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.remove_team_membership(actor text, team text)
RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  DELETE FROM gowitness_internal.team_memberships m WHERE m.account_id = actor AND m.team_id = team;
  IF NOT EXISTS (SELECT 1 FROM gowitness_internal.team_memberships m WHERE m.account_id = actor AND m.is_primary) THEN
    UPDATE gowitness_internal.team_memberships target SET is_primary = true
    WHERE target.account_id = actor AND target.team_id = (
      SELECT m.team_id FROM gowitness_internal.team_memberships m
      WHERE m.account_id = actor ORDER BY m.joined_at, m.team_id LIMIT 1
    );
  END IF;
  -- Leaving the Tracker home group keeps legacy membership checks in sync.
  UPDATE public.users u SET group_id = next.team_id,
    role = CASE WHEN u.role = 'super_admin' THEN u.role ELSE coalesce(next.role,'member') END
  FROM (SELECT (array_agg(m.team_id ORDER BY m.is_primary DESC,m.joined_at,m.team_id))[1] AS team_id,
    (array_agg(m.role ORDER BY m.is_primary DESC,m.joined_at,m.team_id))[1] AS role
    FROM gowitness_internal.team_memberships m WHERE m.account_id = actor) next
  WHERE u.auth_user_id = actor AND u.group_id = team;
END;
$$;
REVOKE ALL ON FUNCTION gowitness_internal.remove_team_membership(text,text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.gowitness_leave_team(p_team text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  PERFORM 1 FROM public.users WHERE auth_user_id = actor FOR UPDATE;
  IF auth.uid() IS NULL OR public.gowitness_my_team_role(p_team) IS NULL THEN
    RAISE EXCEPTION 'No active membership' USING ERRCODE = '42501';
  END IF;
  PERFORM gowitness_internal.remove_team_membership(actor,p_team);
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_team_roster(p_team text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  actor_role text := public.gowitness_my_team_role(p_team);
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR actor_role IS NULL THEN
    RAISE EXCEPTION 'Team access denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'members', coalesce((SELECT jsonb_agg(jsonb_build_object('id', u.auth_user_id, 'name', u.full_name, 'role', m.role)
      ORDER BY u.full_name, u.auth_user_id) FROM gowitness_internal.team_memberships m
      JOIN public.users u ON u.auth_user_id = m.account_id
      WHERE m.team_id = p_team AND m.account_id <> actor), '[]'),
    'code', CASE WHEN actor_role IN ('admin','director','super_admin') THEN
      (SELECT i.code FROM gowitness_internal.team_invites i WHERE i.team_id = p_team AND i.expires_at > now()) END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_team_invite(p_team text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor public.users;
  candidate text;
  random_bits text;
BEGIN
  SELECT u.* INTO actor FROM public.users u WHERE u.auth_user_id = public.current_profile_id() FOR UPDATE;
  IF auth.uid() IS NULL OR actor.auth_user_id IS NULL OR p_team IS NULL OR NOT coalesce(public.gowitness_my_team_role(p_team) IN ('admin','director','super_admin'), false) THEN
    RAISE EXCEPTION 'Invite access denied' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-team-invite:' || p_team, 0));
  SELECT i.code INTO candidate FROM gowitness_internal.team_invites i
    WHERE i.team_id = p_team AND i.expires_at > now();
  IF FOUND THEN RETURN candidate; END IF;
  LOOP
    random_bits := replace(gen_random_uuid()::text, '-', '');
    SELECT string_agg(substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
      1 + (('x' || substr(random_bits, n, 2))::bit(8)::int % 32), 1), '' ORDER BY n)
      INTO candidate FROM generate_series(1, 11, 2) n;
    BEGIN
      INSERT INTO gowitness_internal.team_invites (team_id, code, expires_at)
      VALUES (p_team, candidate, now() + interval '24 hours')
      ON CONFLICT (team_id) DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at;
      RETURN candidate;
    EXCEPTION WHEN unique_violation THEN
      -- Generate a fresh code if another team already has this one.
    END;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_join_team(p_code text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor public.users;
  target_team text;
  attempt_count integer;
BEGIN
  SELECT u.* INTO actor FROM public.users u WHERE u.auth_user_id = public.current_profile_id() FOR UPDATE;
  IF auth.uid() IS NULL OR actor.auth_user_id IS NULL THEN
    RAISE EXCEPTION 'A regular staging account is required' USING ERRCODE = '42501';
  END IF;
  IF p_code IS NULL OR p_code !~ '^[A-Z0-9]{6}$' THEN RETURN 'invalid'; END IF;
  INSERT INTO gowitness_internal.team_invite_attempts AS attempts (account_id, window_started_at, attempts)
    VALUES (actor.auth_user_id, now(), 1)
  ON CONFLICT (account_id) DO UPDATE SET
    attempts = CASE WHEN attempts.window_started_at <= now() - interval '15 minutes' THEN 1
      ELSE least(attempts.attempts + 1, 11) END,
    window_started_at = CASE WHEN attempts.window_started_at <= now() - interval '15 minutes'
      THEN now() ELSE attempts.window_started_at END
  RETURNING attempts.attempts INTO attempt_count;
  IF attempt_count > 10 THEN RETURN 'rate_limited'; END IF;
  SELECT i.team_id INTO target_team FROM gowitness_internal.team_invites i
    WHERE i.code = p_code AND i.expires_at > now();
  IF NOT FOUND THEN RETURN 'invalid'; END IF;
  IF public.gowitness_my_team_role(target_team) IS NOT NULL THEN RETURN 'already_assigned'; END IF;
  PERFORM gowitness_internal.add_team_membership(actor.auth_user_id, target_team, 'member');
  RETURN 'joined';
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_manage_team_member(p_team text, p_member text, p_action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  actor_role text;
  target_role text;
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR p_team IS NULL OR p_member IS NULL
    OR actor = p_member OR p_action IS NULL OR p_action NOT IN ('promote','demote','remove') THEN
    RAISE EXCEPTION 'Team action denied' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.users u WHERE u.auth_user_id IN (actor, p_member) ORDER BY u.auth_user_id FOR UPDATE;
  actor_role := public.gowitness_my_team_role(p_team);
  SELECT m.role INTO target_role FROM gowitness_internal.team_memberships m
    WHERE m.account_id = p_member AND m.team_id = p_team;
  IF NOT coalesce((
    (actor_role IN ('director','super_admin') AND (
      (p_action = 'promote' AND target_role = 'member') OR
      (p_action = 'demote' AND target_role = 'admin') OR
      (p_action = 'remove' AND target_role IN ('member','admin'))))
    OR (actor_role = 'admin' AND p_action = 'remove' AND target_role = 'member')
  ), false) THEN
    RAISE EXCEPTION 'Team action denied' USING ERRCODE = '42501';
  END IF;
  IF p_action = 'remove' THEN
    PERFORM gowitness_internal.remove_team_membership(p_member,p_team);
  ELSE
    UPDATE gowitness_internal.team_memberships SET role = CASE WHEN p_action = 'promote' THEN 'admin' ELSE 'member' END
    WHERE account_id = p_member AND team_id = p_team;
    UPDATE public.users SET role = CASE WHEN p_action = 'promote' THEN 'admin' ELSE 'member' END
    WHERE auth_user_id = p_member AND group_id = p_team AND role <> 'super_admin';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_primary_team_id(), public.gowitness_my_team_role(text),
  public.gowitness_my_teams(), public.gowitness_create_team(text,text), public.gowitness_set_primary_team(text),
  public.gowitness_leave_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_primary_team_id(), public.gowitness_my_team_role(text),
  public.gowitness_my_teams(), public.gowitness_create_team(text,text), public.gowitness_set_primary_team(text),
  public.gowitness_leave_team(text) TO authenticated;
COMMIT;
