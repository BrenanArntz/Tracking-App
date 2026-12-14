BEGIN;

CREATE OR REPLACE FUNCTION gowitness_internal.check_event_rsvp_deadline()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  deadline timestamptz;
BEGIN
  -- Lock the schedule through the RSVP write so a concurrent edit cannot change the deadline.
  SELECT CASE
    WHEN e.end_date IS NULL OR e.end_date = (e.event_datetime AT TIME ZONE e.event_timezone)::date
      THEN e.event_datetime + interval '5 hours'
    ELSE (e.end_date + 1)::timestamp AT TIME ZONE e.event_timezone
  END INTO deadline
  FROM public.events e WHERE e.id = NEW.event_id FOR SHARE;

  IF deadline <= clock_timestamp() THEN
    RAISE EXCEPTION 'RSVPs are closed for this event' USING ERRCODE = 'GW001';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION gowitness_internal.check_event_rsvp_deadline() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS event_rsvp_deadline ON public.event_rsvps;
CREATE TRIGGER event_rsvp_deadline BEFORE INSERT OR UPDATE ON public.event_rsvps
  FOR EACH ROW EXECUTE FUNCTION gowitness_internal.check_event_rsvp_deadline();

COMMIT;
