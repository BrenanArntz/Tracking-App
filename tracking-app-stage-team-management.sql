-- Apply only to tracking-app-dev. Invitations are for existing signed-in accounts
-- without an assigned group. Redeeming one never replaces a current membership.
BEGIN;
CREATE TABLE IF NOT EXISTS gowitness_internal.team_invites (
  team_id text PRIMARY KEY REFERENCES public.groups(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{6}$'),
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS gowitness_internal.team_invite_attempts (
  account_id text PRIMARY KEY REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts > 0)
);
ALTER TABLE gowitness_internal.team_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE gowitness_internal.team_invite_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.team_invites, gowitness_internal.team_invite_attempts FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gowitness_team_roster(p_team text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR p_team IS DISTINCT FROM public.current_profile_group_id() THEN
    RAISE EXCEPTION 'Team access denied' USING ERRCODE = '42501';
  END IF;
  IF p_team IS NULL THEN RETURN jsonb_build_object('members', '[]'::jsonb); END IF;
  RETURN jsonb_build_object(
    'members', coalesce((SELECT jsonb_agg(jsonb_build_object('id', u.auth_user_id, 'name', u.full_name, 'role', u.role)
      ORDER BY u.full_name, u.auth_user_id) FROM public.users u WHERE u.group_id = p_team AND u.auth_user_id <> actor), '[]'),
    'code', CASE WHEN public.current_profile_role() IN ('admin','director','super_admin') THEN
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
  IF auth.uid() IS NULL OR actor.auth_user_id IS NULL OR p_team IS NULL OR p_team IS DISTINCT FROM actor.group_id
    OR actor.role NOT IN ('admin','director','super_admin') THEN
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
  IF auth.uid() IS NULL OR actor.auth_user_id IS NULL OR actor.role <> 'member' THEN
    RAISE EXCEPTION 'A regular staging account is required' USING ERRCODE = '42501';
  END IF;
  IF actor.group_id IS NOT NULL THEN RETURN 'already_assigned'; END IF;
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
  UPDATE public.users SET group_id = target_team WHERE auth_user_id = actor.auth_user_id;
  RETURN 'joined';
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_manage_team_member(p_team text, p_member text, p_action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor_id text := public.current_profile_id();
  actor public.users;
  target public.users;
BEGIN
  IF auth.uid() IS NULL OR actor_id IS NULL OR p_team IS NULL OR p_member IS NULL
    OR actor_id = p_member OR p_action IS NULL OR p_action NOT IN ('promote','demote','remove') THEN
    RAISE EXCEPTION 'Team action denied' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.users u WHERE u.auth_user_id IN (actor_id, p_member) ORDER BY u.auth_user_id FOR UPDATE;
  SELECT * INTO actor FROM public.users WHERE auth_user_id = actor_id;
  SELECT * INTO target FROM public.users WHERE auth_user_id = p_member;
  IF actor.group_id IS DISTINCT FROM p_team OR target.group_id IS DISTINCT FROM p_team OR NOT coalesce((
    (actor.role IN ('director','super_admin') AND (
      (p_action = 'promote' AND target.role = 'member') OR
      (p_action = 'demote' AND target.role = 'admin') OR
      (p_action = 'remove' AND target.role IN ('member','admin'))))
    OR (actor.role = 'admin' AND p_action = 'remove' AND target.role = 'member')
  ), false) THEN
    RAISE EXCEPTION 'Team action denied' USING ERRCODE = '42501';
  END IF;
  UPDATE public.users SET
    role = CASE WHEN p_action = 'promote' THEN 'admin' ELSE 'member' END,
    group_id = CASE WHEN p_action = 'remove' THEN NULL ELSE group_id END
  WHERE auth_user_id = p_member;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_team_roster(text), public.gowitness_team_invite(text),
  public.gowitness_join_team(text), public.gowitness_manage_team_member(text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_team_roster(text), public.gowitness_team_invite(text),
  public.gowitness_join_team(text), public.gowitness_manage_team_member(text,text,text) TO authenticated;
COMMIT;
