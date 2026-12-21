-- Your accent colour per theme (Settings → Appearance), e.g.
-- {"focus": "#6d4fd8", "stone": "#4f7d5c"}. Empty: every theme's own colour.
alter table public.profiles add column if not exists accents jsonb not null default '{}'::jsonb;
alter table public.profiles drop constraint if exists profiles_accents_check;
alter table public.profiles add constraint profiles_accents_check
  check (jsonb_typeof(accents) = 'object' and pg_column_size(accents) < 2048);
