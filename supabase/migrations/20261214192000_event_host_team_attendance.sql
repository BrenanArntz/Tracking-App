BEGIN;

CREATE OR REPLACE FUNCTION gowitness_internal.can_attend_event(event public.events)
RETURNS boolean
LANGUAGE SQL
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM gowitness_internal.event_memberships() m
    WHERE m.team_id = event.group_id
      OR event.audience_mode = 'everyone'
      OR (event.audience_mode = 'legacy' AND m.team_id = event.group_id)
      OR EXISTS (
        SELECT 1 FROM public.event_teams t
        WHERE t.event_id = event.id AND t.team_id = m.team_id
      )
  )
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
