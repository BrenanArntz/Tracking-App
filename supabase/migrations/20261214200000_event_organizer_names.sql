BEGIN;

UPDATE public.events e
SET organizer_name = u.full_name
FROM public.users u
WHERE e.organizer_id = u.auth_user_id
  AND nullif(btrim(e.organizer_name), '') IS NULL
  AND nullif(btrim(u.full_name), '') IS NOT NULL;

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

NOTIFY pgrst, 'reload schema';

COMMIT;
