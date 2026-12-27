-- How an event repeats, or null for once. Its dates and times are those of the
-- first one; the app works out the rest (src/lib/events.js).
alter table public.events add column if not exists repeats text;
alter table public.events drop constraint if exists events_repeats_known;
alter table public.events add constraint events_repeats_known
  check (repeats in ('daily', 'weekly', 'monthly', 'yearly'));
