-- Optional, author-only city records. Keep GPS data out of shared chat feeds.
CREATE TABLE IF NOT EXISTS public.chat_localities (
  chat_id text PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('device', 'event')),
  geoname_id integer NOT NULL CHECK (geoname_id > 0),
  city text NOT NULL CHECK (length(trim(city)) BETWEEN 1 AND 120),
  region text NOT NULL CHECK (length(region) <= 16),
  country text NOT NULL CHECK (length(country) = 2)
);
ALTER TABLE public.chat_localities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_localities FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.chat_localities TO authenticated;

DROP POLICY IF EXISTS read_own_chat_locality ON public.chat_localities;
CREATE POLICY read_own_chat_locality ON public.chat_localities
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.chat_logs c
    WHERE c.id = chat_localities.chat_id AND c.author_id = auth.uid()::text
  ));
DROP POLICY IF EXISTS insert_own_chat_locality ON public.chat_localities;
CREATE POLICY insert_own_chat_locality ON public.chat_localities
  FOR INSERT TO authenticated WITH CHECK (EXISTS (
    SELECT 1 FROM public.chat_logs c
    WHERE c.id = chat_localities.chat_id AND c.author_id = auth.uid()::text
  ));
