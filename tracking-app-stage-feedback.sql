-- Apply only to tracking-app-dev. Report content is readable to signed-in users.
BEGIN;
CREATE TABLE IF NOT EXISTS public.gowitness_feedback (
  id uuid PRIMARY KEY,
  author_id text NOT NULL,
  author_name text NOT NULL,
  type text NOT NULL CHECK (type IN ('bug','suggestion','readability','usability','other')),
  description text NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  version text NOT NULL CHECK (version ~ '^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$'),
  device text NOT NULL CHECK (device IN ('Mobile','Desktop')),
  status text NOT NULL DEFAULT 'Unread' CHECK (status IN ('Unread','Planned','Complete','Declined'))
);
CREATE TABLE IF NOT EXISTS public.gowitness_feedback_notes (
  report_id uuid PRIMARY KEY REFERENCES public.gowitness_feedback(id) ON DELETE CASCADE,
  note text NOT NULL CHECK (length(btrim(note)) BETWEEN 1 AND 2000)
);
ALTER TABLE public.gowitness_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gowitness_feedback_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gowitness_feedback, public.gowitness_feedback_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, author_name, type, description, submitted_at, version, device, status) ON public.gowitness_feedback TO authenticated;
GRANT SELECT ON public.gowitness_feedback_notes TO authenticated;

DROP POLICY IF EXISTS gowitness_feedback_signed_in_read ON public.gowitness_feedback;
CREATE POLICY gowitness_feedback_signed_in_read ON public.gowitness_feedback
  FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL);
DROP POLICY IF EXISTS gowitness_feedback_note_owner_read ON public.gowitness_feedback_notes;
CREATE POLICY gowitness_feedback_note_owner_read ON public.gowitness_feedback_notes
  FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND public.is_super_admin());

CREATE OR REPLACE FUNCTION public.gowitness_feedback_catalog(p_after uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'can_manage', auth.uid() IS NOT NULL AND coalesce(public.is_super_admin(), false),
    'reports', coalesce((SELECT jsonb_agg(jsonb_strip_nulls(to_jsonb(page)) ORDER BY page.id) FROM (
      SELECT f.id, f.author_name, f.type, f.description, f.submitted_at, f.version, f.device, f.status, n.note
      FROM public.gowitness_feedback f LEFT JOIN public.gowitness_feedback_notes n ON n.report_id = f.id
      WHERE p_after IS NULL OR f.id > p_after
      ORDER BY f.id LIMIT 100
    ) page), '[]')
  );
$$;

CREATE OR REPLACE FUNCTION public.gowitness_submit_feedback(
  p_id uuid, p_type text, p_description text, p_version text, p_device text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.gowitness_feedback (id, author_id, author_name, type, description, version, device)
  SELECT p_id, actor, u.full_name, p_type, btrim(p_description), p_version, p_device
  FROM public.users u WHERE u.auth_user_id = actor
  ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.gowitness_feedback f WHERE f.id = p_id AND f.author_id = actor
      AND f.type = p_type AND f.description = btrim(p_description) AND f.version = p_version AND f.device = p_device
  ) THEN
    RAISE EXCEPTION 'Feedback ID already in use' USING ERRCODE = '23505';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_manage_feedback(p_id uuid, p_action text, p_value text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.is_super_admin(), false) THEN
    RAISE EXCEPTION 'Feedback moderation denied' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.gowitness_feedback f WHERE f.id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Feedback report unavailable' USING ERRCODE = 'PT409';
  END IF;

  CASE p_action
    WHEN 'status' THEN
      UPDATE public.gowitness_feedback SET status = p_value WHERE id = p_id;
    WHEN 'note' THEN
      IF coalesce(btrim(p_value), '') = '' THEN
        DELETE FROM public.gowitness_feedback_notes WHERE report_id = p_id;
      ELSE
        INSERT INTO public.gowitness_feedback_notes (report_id, note) VALUES (p_id, btrim(p_value))
        ON CONFLICT (report_id) DO UPDATE SET note = EXCLUDED.note;
      END IF;
    WHEN 'delete' THEN
      DELETE FROM public.gowitness_feedback WHERE id = p_id;
    ELSE
      RAISE EXCEPTION 'Invalid feedback action' USING ERRCODE = '22023';
  END CASE;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_feedback_catalog(uuid), public.gowitness_submit_feedback(uuid,text,text,text,text),
  public.gowitness_manage_feedback(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_feedback_catalog(uuid), public.gowitness_submit_feedback(uuid,text,text,text,text),
  public.gowitness_manage_feedback(uuid,text,text) TO authenticated;
COMMIT;
