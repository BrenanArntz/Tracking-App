BEGIN;

CREATE SCHEMA IF NOT EXISTS gowitness_internal;

-- Only the most recent settings for each week are needed. Removing a goal
-- ends its history, but never clears this week's celebration receipt.
CREATE TABLE IF NOT EXISTS gowitness_internal.weekly_targets (
  account_id text REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  week_start date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  changed_at timestamptz NOT NULL DEFAULT now(),
  unit text NOT NULL,
  target integer NOT NULL,
  PRIMARY KEY (account_id, week_start),
  CHECK ((unit = 'chats' AND target IN (1,2,3,5,8,10,15,20))
      OR (unit = 'minutes' AND target IN (15,30,60,90,120,180)))
);
CREATE TABLE IF NOT EXISTS gowitness_internal.weekly_celebrations (
  account_id text REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  week_start date NOT NULL,
  PRIMARY KEY (account_id, week_start)
);
ALTER TABLE gowitness_internal.weekly_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE gowitness_internal.weekly_celebrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.weekly_targets, gowitness_internal.weekly_celebrations FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS gowitness_internal.weekly_reactions (
  team_id text REFERENCES public.groups(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  recipient text REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  sender text REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  emoji text CHECK (emoji IN ('🙌','🔥','🙏')),
  PRIMARY KEY (team_id,week_start,recipient,sender,emoji),
  CHECK (sender <> recipient)
);
ALTER TABLE gowitness_internal.weekly_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.weekly_reactions FROM PUBLIC, anon, authenticated;

-- Use a server clock for the fresh-start boundary, independent of the device
-- clock and quarter-hour rounding. Existing chats predate every new goal.
CREATE TABLE IF NOT EXISTS gowitness_internal.goal_log_times (
  chat_id text PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE,
  logged_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE gowitness_internal.goal_log_times ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.goal_log_times FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION gowitness_internal.record_goal_log_time()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO gowitness_internal.goal_log_times(chat_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION gowitness_internal.record_goal_log_time() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS record_goal_log_time ON public.chat_logs;
CREATE TRIGGER record_goal_log_time AFTER INSERT ON public.chat_logs
FOR EACH ROW EXECUTE FUNCTION gowitness_internal.record_goal_log_time();

-- Include linked witnesses where that extension is installed.
DO $$
BEGIN
  IF to_regclass('gowitness_internal.chat_witnesses') IS NULL THEN
    CREATE OR REPLACE VIEW gowitness_internal.goal_witnesses AS
      SELECT NULL::text AS chat_id, NULL::text AS account_id WHERE false;
  ELSE
    CREATE OR REPLACE VIEW gowitness_internal.goal_witnesses AS
      SELECT chat_id::text, account_id::text FROM gowitness_internal.chat_witnesses;
  END IF;
END;
$$;
REVOKE ALL ON gowitness_internal.goal_witnesses FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gowitness_weekly_goals(
  p_timezone text, p_action text DEFAULT 'read', p_unit text DEFAULT NULL,
  p_target integer DEFAULT NULL, p_revision timestamptz DEFAULT NULL,
  p_recipient text DEFAULT NULL, p_emoji text DEFAULT NULL, p_selected boolean DEFAULT NULL,
  p_week date DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  team text;
  team_name text;
  zone text;
  today date;
  current_week date;
  revision timestamptz;
  result jsonb;
  celebrate boolean := false;
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  -- Profile group is the primary team, never the dashboard filter or an
  -- administrator's selected group. System accounts have personal goals.
  SELECT g.id, g.name, g.timezone INTO team, team_name, zone
    FROM public.users u JOIN public.groups g ON g.id = u.group_id
    WHERE u.auth_user_id = actor AND g.id <> 'system';
  IF team IS NULL THEN zone := p_timezone; END IF;
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_timezone_names WHERE name = zone) THEN
    RAISE EXCEPTION 'Unknown goal time zone';
  END IF;
  today := (now() AT TIME ZONE zone)::date;
  -- Calendar arithmetic in the primary zone keeps Wednesday midnight stable across DST.
  current_week := today - ((extract(isodow FROM today)::int + 4) % 7);
  IF p_action IN ('save','remove') THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(actor, 172));
    SELECT max(changed_at) INTO revision FROM gowitness_internal.weekly_targets WHERE account_id = actor;
    IF revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'Goal has changed' USING ERRCODE = '40001'; END IF;
    IF p_action = 'remove' THEN
      DELETE FROM gowitness_internal.weekly_reactions WHERE recipient = actor AND week_start = current_week;
      DELETE FROM gowitness_internal.weekly_targets WHERE account_id = actor;
    ELSE
      INSERT INTO gowitness_internal.weekly_targets(account_id,week_start,unit,target)
      VALUES(actor,current_week,p_unit,p_target)
      ON CONFLICT (account_id,week_start) DO UPDATE
      SET unit = excluded.unit, target = excluded.target, changed_at = now();
    END IF;
  ELSIF p_action IS NULL OR p_action NOT IN ('read','react') THEN
    RAISE EXCEPTION 'Unknown goal action';
  END IF;

  WITH settings AS (
    SELECT t.*, u.full_name,
      lead(week_start) OVER w AS next_week,
      min(t.created_at) OVER (PARTITION BY account_id) AS started
    FROM gowitness_internal.weekly_targets t JOIN public.users u ON u.auth_user_id = t.account_id
    WHERE (u.auth_user_id = actor OR u.group_id = team) AND week_start <= current_week
    WINDOW w AS (PARTITION BY account_id ORDER BY week_start)
  ), credits AS (
    -- One row per (chat, account), even when several credit paths match.
    SELECT c.id, l.logged_at, witness.account_id,
      CASE WHEN c.chat_time IS NULL OR g.id = 'system' OR g.timezone = zone THEN c.log_date
           ELSE (((c.log_date + c.chat_time) AT TIME ZONE g.timezone) AT TIME ZONE zone)::date END AS day,
      CASE c.chat_duration WHEN 'under-10m' THEN 10 WHEN '10-20m' THEN 20
        WHEN 'about-30m' THEN 30 WHEN 'about-45m' THEN 45 WHEN 'about-1h' THEN 60
        WHEN 'about-1-5h' THEN 90 WHEN '90m-plus' THEN 90 ELSE 0 END AS minutes
    FROM gowitness_internal.goal_log_times l JOIN public.chat_logs c ON c.id = l.chat_id
    JOIN public.groups g ON g.id = c.group_id
    CROSS JOIN LATERAL (
      SELECT c.author_id AS account_id UNION SELECT unnest(c.evangelists)
      UNION SELECT w.account_id FROM gowitness_internal.goal_witnesses w WHERE w.chat_id = c.id
    ) witness
    WHERE c.log_date BETWEEN (SELECT coalesce(min(week_start),current_week) FROM settings WHERE account_id = actor) - 2 AND today + 2
  ), running AS (
    SELECT s.account_id, c.day - ((extract(isodow FROM c.day)::int + 4) % 7) AS period, c.logged_at, s.target,
      sum(CASE WHEN s.unit = 'minutes' THEN c.minutes ELSE 1 END)
        OVER (PARTITION BY s.account_id, c.day - ((extract(isodow FROM c.day)::int + 4) % 7) ORDER BY c.logged_at,c.id) AS amount
    FROM settings s JOIN credits c ON c.account_id = s.account_id
      AND c.logged_at >= s.started AND c.day >= s.week_start AND c.day < coalesce(s.next_week,today+1)
    WHERE c.day >= current_week OR s.account_id = actor
  ), totals AS (
    SELECT account_id, period, max(amount) AS amount, min(logged_at) FILTER (WHERE amount >= target) AS reached
    FROM running GROUP BY account_id,period
  ), roster AS (
    SELECT s.account_id, s.account_id = actor AS mine, s.full_name AS name, s.unit, s.target,
      coalesce(t.amount,0) AS value, s.changed_at AS revision,
      CASE WHEN t.reached IS NOT NULL THEN greatest(t.reached,s.changed_at) END AS reached,
      coalesce(t.reached > s.changed_at,false) AS earned
    FROM settings s LEFT JOIN totals t ON s.account_id = t.account_id AND t.period = current_week
    WHERE s.next_week IS NULL
  )
  SELECT jsonb_build_object(
    'team',team_name,'zone',zone,'day',today,'week',current_week,
    'reset', (today+1)::timestamp AT TIME ZONE zone,
    'mine',(SELECT to_jsonb(r) FROM roster r WHERE mine),
    'people',coalesce((SELECT jsonb_agg(to_jsonb(r)-'revision'-'earned') FROM roster r WHERE team IS NOT NULL),'[]'),
    'weeks',coalesce((SELECT jsonb_agg(period ORDER BY period DESC) FROM totals WHERE account_id=actor AND reached IS NOT NULL),'[]')
  ) INTO result;

  -- Only allow reactions to completed, current primary-team goals. Desired
  -- state makes repeating a request safe, including after a lost response.
  IF p_action = 'react' THEN
    IF team IS NULL OR p_week IS DISTINCT FROM current_week OR p_selected IS NULL
       OR p_emoji IS NULL OR p_emoji NOT IN ('🙌','🔥','🙏') OR p_recipient = actor
       OR NOT EXISTS (SELECT FROM jsonb_array_elements(result->'people') person
         WHERE person->>'account_id' = p_recipient AND person->>'reached' IS NOT NULL) THEN
      RAISE EXCEPTION 'Goal unavailable';
    END IF;
    IF p_selected THEN
      INSERT INTO gowitness_internal.weekly_reactions VALUES(team,current_week,p_recipient,actor,p_emoji)
        ON CONFLICT DO NOTHING;
    ELSE
      DELETE FROM gowitness_internal.weekly_reactions
        WHERE team_id=team AND week_start=current_week AND recipient=p_recipient AND sender=actor AND emoji=p_emoji;
    END IF;
  END IF;
  SELECT result || jsonb_build_object('reactions',coalesce(jsonb_agg(to_jsonb(r)),'[]')) INTO result
    FROM (
      SELECT recipient, emoji, count(*) AS total, bool_or(sender=actor) AS selected
      FROM gowitness_internal.weekly_reactions
      WHERE team_id=team AND week_start=current_week AND recipient IN (
        SELECT person->>'account_id' FROM jsonb_array_elements(result->'people') person
        WHERE person->>'reached' IS NOT NULL)
      GROUP BY recipient,emoji
    ) r;

  -- The unique receipt makes concurrent refreshes and cross-device retries safe.
  IF p_action = 'read' AND (result->'mine'->>'earned')::boolean THEN
    INSERT INTO gowitness_internal.weekly_celebrations VALUES(actor,current_week) ON CONFLICT DO NOTHING;
    celebrate := FOUND;
  END IF;
  RETURN result || jsonb_build_object('celebrate',celebrate);
END;
$$;
REVOKE ALL ON FUNCTION public.gowitness_weekly_goals(text,text,text,integer,timestamptz,text,text,boolean,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gowitness_weekly_goals(text,text,text,integer,timestamptz,text,text,boolean,date) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
