BEGIN;

-- Existing team resources keep their original audience. Keep copies of old
-- app-wide defaults for recovery, with one canonical row per default key.
ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS audience_mode text NOT NULL DEFAULT 'legacy'
    CHECK (audience_mode IN ('legacy', 'everyone', 'selected', 'all_my_teams', 'superseded')),
  ADD COLUMN IF NOT EXISTS audience_team_ids text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.resources ALTER COLUMN group_id DROP NOT NULL;
ALTER TABLE public.resources DROP CONSTRAINT IF EXISTS resources_group_id_fkey;
ALTER TABLE public.resources ADD CONSTRAINT resources_group_id_fkey
  FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE SET NULL;

WITH defaults AS (
  SELECT id, row_number() OVER (
    PARTITION BY coalesce(nullif(default_key, ''), id)
    ORDER BY (id = default_key) DESC NULLS LAST, updated_at DESC NULLS LAST, id
  ) AS copy_number
  FROM public.resources
  WHERE is_default AND audience_mode IN ('legacy', 'everyone', 'superseded')
)
UPDATE public.resources r
SET audience_mode = CASE WHEN d.copy_number = 1 THEN 'everyone' ELSE 'superseded' END
FROM defaults d
WHERE r.id = d.id AND r.audience_mode = 'legacy';

CREATE OR REPLACE FUNCTION gowitness_internal.resource_is_global_manager()
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(public.current_profile_role() IN ('super_admin', 'super_owner'), false);
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_manage_resource_team(team text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT gowitness_internal.resource_is_global_manager() OR EXISTS (
    SELECT 1 FROM gowitness_internal.event_memberships() m
    WHERE m.team_id = team AND m.team_role IN ('owner', 'director', 'admin', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.resource_audience(resource public.resources)
RETURNS text[] LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT CASE WHEN resource.audience_mode = 'legacy' AND resource.group_id IS NOT NULL
    THEN ARRAY[resource.group_id] ELSE resource.audience_team_ids END;
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_edit_resource(resource public.resources)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT resource.audience_mode <> 'superseded'
    AND (gowitness_internal.resource_is_global_manager() OR (
      resource.audience_mode <> 'everyone'
      AND gowitness_internal.can_manage_resource_team(resource.group_id)));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_resource_catalog()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH viewer AS (
    SELECT auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL AS signed_in,
      gowitness_internal.resource_is_global_manager() AS global_manager
  ), memberships AS MATERIALIZED (
    SELECT m.team_id, bool_or(m.is_primary) AS is_primary,
      bool_or(m.team_role IN ('owner', 'director', 'admin', 'super_admin')) AS can_manage
    FROM gowitness_internal.event_memberships() m CROSS JOIN viewer v
    WHERE v.signed_in
    GROUP BY m.team_id
  ), teams AS (
    SELECT g.id, g.name, true AS is_member, m.is_primary,
      (v.global_manager OR m.can_manage) AS can_manage
    FROM memberships m JOIN public.groups g ON g.id = m.team_id CROSS JOIN viewer v
  )
  SELECT jsonb_build_object(
    'global_manager', v.signed_in AND v.global_manager,
    'teams', coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.is_primary DESC, t.name, t.id) FROM teams t), '[]'),
    'resources', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', r.id, 'group_id', r.group_id, 'title', r.title, 'url', r.url, 'description', r.description,
        'audience_mode', CASE WHEN r.audience_mode = 'legacy' THEN 'selected' ELSE r.audience_mode END,
        'team_ids', ARRAY(SELECT t.id FROM teams t WHERE t.id = ANY(gowitness_internal.resource_audience(r))),
        'has_other_selected_teams', r.audience_mode IN ('legacy', 'selected')
          AND gowitness_internal.can_edit_resource(r) AND EXISTS (
            SELECT 1 FROM public.groups g WHERE g.id = ANY(gowitness_internal.resource_audience(r))
            AND NOT EXISTS (SELECT 1 FROM teams t WHERE t.id = g.id)
          ),
        'can_edit', gowitness_internal.can_edit_resource(r)
      ) ORDER BY r.created_at DESC, r.id)
      FROM public.resources r
      WHERE v.signed_in AND r.audience_mode <> 'superseded'
        AND (v.global_manager OR r.audience_mode = 'everyone' OR EXISTS (
          SELECT 1 FROM memberships m WHERE m.team_id = ANY(gowitness_internal.resource_audience(r))
        ) OR gowitness_internal.can_edit_resource(r))
    ), '[]')
  )
  FROM viewer v;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_save_resource(
  p_id text, p_edit boolean, p_host_team text, p_title text, p_url text,
  p_description text, p_audience text, p_team_ids text[]
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  existing public.resources;
  host_team text;
  audience text[];
  global_manager boolean := gowitness_internal.resource_is_global_manager();
BEGIN
  IF auth.uid() IS NULL OR public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'Sign in to save resources' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL OR length(p_id) NOT BETWEEN 1 AND 200
    OR length(btrim(coalesce(p_title, ''))) NOT BETWEEN 1 AND 300
    OR length(coalesce(p_description, '')) > 5000 OR length(coalesce(p_url, '')) > 4096
    OR coalesce(p_url, '') !~* '^https?://[^[:space:]/?#]+[^[:space:]]*$'
    OR p_audience IS NULL OR p_audience NOT IN ('everyone', 'selected', 'all_my_teams') THEN
    RAISE EXCEPTION 'Invalid resource fields' USING ERRCODE = '22023';
  END IF;

  -- Keep a repeated create from adding a second resource. An edit always
  -- checks authorization against the current record and its original team.
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-resource:' || p_id, 0));
  SELECT r.* INTO existing FROM public.resources r WHERE r.id = p_id FOR UPDATE;
  IF p_edit IS TRUE THEN
    IF existing.id IS NULL OR NOT gowitness_internal.can_edit_resource(existing) THEN
      RAISE EXCEPTION 'Resource edit denied' USING ERRCODE = '42501';
    END IF;
    host_team := existing.group_id;
  ELSE
    host_team := p_host_team;
    IF NOT gowitness_internal.can_manage_resource_team(host_team)
      OR (host_team IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.groups WHERE id = host_team)) THEN
      RAISE EXCEPTION 'Resource creation denied for this team' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF p_audience = 'everyone' THEN
    IF NOT global_manager THEN
      RAISE EXCEPTION 'App-wide sharing requires an app owner or Super Admin' USING ERRCODE = '42501';
    END IF;
    audience := '{}';
  ELSIF p_audience = 'all_my_teams' THEN
    IF p_edit IS TRUE AND existing.audience_mode = 'all_my_teams' THEN
      audience := existing.audience_team_ids;
    ELSE
      SELECT ARRAY(SELECT DISTINCT g.id FROM gowitness_internal.event_memberships() m
        JOIN public.groups g ON g.id = m.team_id ORDER BY g.id) INTO audience;
    END IF;
  ELSE
    IF EXISTS (
      SELECT 1 FROM unnest(coalesce(p_team_ids, '{}')) AS requested(id)
      WHERE requested.id IS NULL
        OR NOT EXISTS (
          SELECT 1 FROM gowitness_internal.event_memberships() m
          JOIN public.groups g ON g.id = m.team_id WHERE m.team_id = requested.id
        )
    ) THEN
      RAISE EXCEPTION 'Resource sharing denied for a selected team' USING ERRCODE = '42501';
    END IF;
    -- An eligible editor can keep existing recipients it cannot select, but
    -- it can only add teams it currently belongs to.
    SELECT ARRAY(
      SELECT DISTINCT g.id FROM public.groups g
      WHERE g.id = ANY(coalesce(p_team_ids, '{}')) OR (
        p_edit IS TRUE AND existing.audience_mode IN ('legacy', 'selected')
        AND g.id = ANY(gowitness_internal.resource_audience(existing))
        AND NOT EXISTS (SELECT 1 FROM gowitness_internal.event_memberships() m WHERE m.team_id = g.id)
      )
      ORDER BY g.id
    ) INTO audience;
  END IF;

  IF p_audience <> 'everyone' AND cardinality(audience) = 0 THEN
    RAISE EXCEPTION 'Select at least one team' USING ERRCODE = '22023';
  END IF;

  IF p_edit IS TRUE THEN
    UPDATE public.resources r
    SET title = p_title, url = p_url, description = coalesce(p_description, ''),
      audience_mode = p_audience, audience_team_ids = audience,
      is_default = false, default_key = NULL, updated_at = now()
    WHERE r.id = p_id;
  ELSIF existing.id IS NULL THEN
    INSERT INTO public.resources (id, group_id, title, url, description, audience_mode, audience_team_ids)
    VALUES (p_id, host_team, p_title, p_url, coalesce(p_description, ''), p_audience, audience);
  ELSIF existing.group_id IS DISTINCT FROM host_team OR NOT gowitness_internal.can_edit_resource(existing)
    OR (existing.title, existing.url, coalesce(existing.description, ''), existing.audience_mode, existing.audience_team_ids)
      IS DISTINCT FROM (p_title, p_url, coalesce(p_description, ''), p_audience, audience) THEN
    RAISE EXCEPTION 'Resource ID is in use' USING ERRCODE = '23505';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_delete_resource(p_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  existing public.resources;
BEGIN
  IF auth.uid() IS NULL OR public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'Sign in to delete resources' USING ERRCODE = '42501';
  END IF;
  SELECT r.* INTO existing FROM public.resources r WHERE r.id = p_id FOR UPDATE;
  IF existing.id IS NULL THEN RETURN; END IF;
  IF NOT gowitness_internal.can_edit_resource(existing) THEN
    RAISE EXCEPTION 'Resource deletion denied' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.resources WHERE id = p_id;
END;
$$;

-- Read and write through the audience-aware RPCs. Retire the legacy direct
-- policies, which only understand a resource's original group.
DROP POLICY IF EXISTS resources_select_for_group ON public.resources;
DROP POLICY IF EXISTS resources_insert_for_leader ON public.resources;
DROP POLICY IF EXISTS resources_update_for_leader ON public.resources;
DROP POLICY IF EXISTS resources_delete_for_leader ON public.resources;

REVOKE ALL ON FUNCTION public.gowitness_resource_catalog() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.gowitness_save_resource(text, boolean, text, text, text, text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.gowitness_delete_resource(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_resource_catalog() TO authenticated;
GRANT EXECUTE ON FUNCTION public.gowitness_save_resource(text, boolean, text, text, text, text, text, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gowitness_delete_resource(text) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
