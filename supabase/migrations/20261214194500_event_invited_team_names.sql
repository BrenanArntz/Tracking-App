BEGIN;

CREATE OR REPLACE FUNCTION public.gowitness_event_catalog()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH memberships AS MATERIALIZED (
    SELECT * FROM gowitness_internal.event_memberships() WHERE auth.uid() IS NOT NULL
  ),
  primary_team AS (
    SELECT m.team_id FROM memberships m WHERE m.is_primary LIMIT 1
  )
  SELECT jsonb_build_object(
    'audience_rules', true,
    'primary_team_id', (SELECT team_id FROM primary_team),
    'teams', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id, 'name', g.name,
        'is_member', m.team_id IS NOT NULL,
        'can_broadcast', gowitness_internal.can_broadcast_event(g.id)
      ) ORDER BY g.name, g.id)
      FROM public.groups g LEFT JOIN memberships m ON m.team_id = g.id
      WHERE auth.uid() IS NOT NULL AND (
        m.team_id IS NOT NULL OR public.is_super_admin() OR EXISTS (
          SELECT 1 FROM memberships leader
          WHERE leader.team_role IN ('owner', 'director', 'admin', 'super_admin')
        )
      )
    ), '[]'),
    'events', coalesce((
      SELECT jsonb_agg(
        (to_jsonb(e) - 'organizer_id') || jsonb_build_object(
          'organizer_team_name', g.name,
          'can_edit', gowitness_internal.can_manage_event(e),
          'can_rsvp', gowitness_internal.can_attend_event(e),
          'invited_teams', coalesce((
            SELECT jsonb_agg(jsonb_build_object('id', audience_team.id, 'name', audience_team.name)
              ORDER BY (audience_team.id = e.group_id) DESC, audience_team.name, audience_team.id)
            FROM (
              SELECT host.id, host.name FROM public.groups host WHERE host.id = e.group_id
              UNION
              SELECT invited.id, invited.name FROM public.event_teams t
                JOIN public.groups invited ON invited.id = t.team_id WHERE t.event_id = e.id
            ) audience_team
          ), '[]'),
          'team_ids', ARRAY(
            SELECT t.team_id FROM public.event_teams t WHERE t.event_id = e.id
            UNION SELECT e.group_id WHERE e.audience_mode = 'legacy'
          ),
          'rsvps', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
              'response', r.response, 'name', u.full_name,
              'mine', r.user_id = public.current_profile_id()
            ) ORDER BY u.full_name, r.id)
            FROM public.event_rsvps r
              JOIN public.users u ON u.auth_user_id = r.user_id
            WHERE r.event_id = e.id
          ), '[]')
        ) ORDER BY e.event_datetime, e.id
      )
      FROM public.events e JOIN public.groups g ON g.id = e.group_id
      WHERE auth.uid() IS NOT NULL AND (
        gowitness_internal.can_attend_event(e) OR gowitness_internal.can_manage_event(e)
      )
    ), '[]')
  );
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
