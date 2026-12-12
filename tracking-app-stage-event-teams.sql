-- Apply to tracking-app-dev. Keep events.group_id as the original group.
BEGIN;

CREATE TABLE IF NOT EXISTS public.event_teams (
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  team_id text NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, team_id)
);

ALTER TABLE public.event_teams ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_teams FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS event_teams_team_id_idx ON public.event_teams (team_id);

INSERT INTO public.event_teams (event_id, team_id)
SELECT id, group_id FROM public.events
ON CONFLICT (event_id, team_id) DO NOTHING;

COMMIT;
