BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS profile JSONB NOT NULL DEFAULT '{}'::JSONB;

NOTIFY pgrst, 'reload schema';

COMMIT;
