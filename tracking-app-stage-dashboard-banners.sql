-- Apply only to tracking-app-dev. Regular readers see only active banners for their audience.
BEGIN;
CREATE TABLE IF NOT EXISTS public.gowitness_dashboard_banners (
  id uuid PRIMARY KEY,
  revision uuid NOT NULL,
  message text NOT NULL CHECK (length(btrim(message)) BETWEEN 1 AND 300),
  audience text NOT NULL,
  team_ids text[] NOT NULL DEFAULT '{}',
  style text NOT NULL CHECK (style IN ('info','encouragement','notice')),
  starts_at timestamptz,
  expires_at timestamptz,
  link text NOT NULL DEFAULT '' CHECK (length(link) <= 2048 AND (link = '' OR link ~* '^https?://[^[:space:]]+$')),
  link_page text NOT NULL DEFAULT '' CHECK (link_page IN ('','home','stats','events','log','account','whats-new','donate')),
  link_section text NOT NULL DEFAULT '' CHECK (length(link_section) <= 80 AND link_section ~ '^[a-z0-9-]*$'),
  dismissible boolean NOT NULL DEFAULT true,
  withdrawn boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (starts_at IS NULL OR isfinite(starts_at)),
  CHECK (expires_at IS NULL OR isfinite(expires_at)),
  CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at),
  CHECK (link = '' OR link_page = ''),
  CHECK ((audience = 'everyone' AND cardinality(team_ids) = 0)
    OR (audience = 'owner-teams' AND cardinality(team_ids) BETWEEN 1 AND 50)
    OR (cardinality(team_ids) = 1 AND team_ids[1] = audience))
);

ALTER TABLE public.gowitness_dashboard_banners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gowitness_dashboard_banners FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.gowitness_dashboard_banners TO authenticated;
DROP POLICY IF EXISTS gowitness_read_dashboard_banners ON public.gowitness_dashboard_banners;
CREATE POLICY gowitness_read_dashboard_banners ON public.gowitness_dashboard_banners
  FOR SELECT TO authenticated USING (
    auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL AND (
      public.is_super_admin() OR (
        NOT withdrawn AND (starts_at IS NULL OR starts_at <= now())
        AND (expires_at IS NULL OR expires_at > now())
        AND (audience = 'everyone' OR public.current_profile_group_id() = ANY(team_ids))
      )
    )
  );

CREATE OR REPLACE FUNCTION public.gowitness_dashboard_banner_catalog()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'can_manage', auth.uid() IS NOT NULL AND coalesce(public.is_super_admin(), false),
    'teams', coalesce((SELECT jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name) ORDER BY g.name)
      FROM public.groups g WHERE auth.uid() IS NOT NULL AND public.is_super_admin()), '[]'),
    'banners', coalesce((SELECT jsonb_agg(to_jsonb(b) ORDER BY b.published_at DESC, b.id)
      FROM public.gowitness_dashboard_banners b), '[]')
  );
$$;

CREATE OR REPLACE FUNCTION public.gowitness_write_dashboard_banner(p_action text, p_record jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  target uuid := (p_record->>'id')::uuid;
  existing public.gowitness_dashboard_banners;
  new_row public.gowitness_dashboard_banners;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.is_super_admin(), false) THEN
    RAISE EXCEPTION 'Banner management denied' USING ERRCODE = '42501';
  END IF;
  IF target IS NULL OR p_action IS NULL OR p_action NOT IN ('save','hide','delete') THEN
    RAISE EXCEPTION 'Invalid banner request' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-banner:' || target::text, 0));
  SELECT b.* INTO existing FROM public.gowitness_dashboard_banners b WHERE b.id = target FOR UPDATE;
  IF existing.id IS NOT NULL AND existing.updated_at IS DISTINCT FROM (p_record->>'updated_at')::timestamptz THEN
    RAISE EXCEPTION 'Banner changed; reload before editing it' USING ERRCODE = 'PT409';
  END IF;

  IF p_action = 'delete' THEN
    DELETE FROM public.gowitness_dashboard_banners b WHERE b.id = target
      AND (b.withdrawn OR (b.expires_at IS NOT NULL AND b.expires_at <= now()));
  ELSIF p_action = 'hide' THEN
    UPDATE public.gowitness_dashboard_banners SET withdrawn = true, updated_at = clock_timestamp() WHERE id = target;
  ELSE
    new_row := jsonb_populate_record(NULL::public.gowitness_dashboard_banners, p_record);
    IF EXISTS (SELECT 1 FROM unnest(new_row.team_ids) t(id)
      WHERE NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.id = t.id)) THEN
      RAISE EXCEPTION 'Unknown banner audience team' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.gowitness_dashboard_banners AS b (id, revision, message, audience, team_ids, style, starts_at,
      expires_at, link, link_page, link_section, dismissible, withdrawn)
    VALUES (target, new_row.revision, new_row.message, new_row.audience, coalesce(new_row.team_ids, '{}'),
      new_row.style, new_row.starts_at, new_row.expires_at, new_row.link, new_row.link_page, new_row.link_section,
      new_row.dismissible, coalesce(new_row.withdrawn, false))
    ON CONFLICT (id) DO UPDATE SET revision = EXCLUDED.revision, message = EXCLUDED.message,
      audience = EXCLUDED.audience, team_ids = EXCLUDED.team_ids, style = EXCLUDED.style,
      starts_at = EXCLUDED.starts_at, expires_at = EXCLUDED.expires_at, link = EXCLUDED.link,
      link_page = EXCLUDED.link_page, link_section = EXCLUDED.link_section, dismissible = EXCLUDED.dismissible,
      withdrawn = EXCLUDED.withdrawn, updated_at = clock_timestamp(),
      published_at = CASE WHEN b.revision <> EXCLUDED.revision THEN now() ELSE b.published_at END;
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Banner is unavailable for this action' USING ERRCODE = 'PT409';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_dashboard_banner_catalog(), public.gowitness_write_dashboard_banner(text,jsonb)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_dashboard_banner_catalog(), public.gowitness_write_dashboard_banner(text,jsonb)
  TO authenticated;
COMMIT;
