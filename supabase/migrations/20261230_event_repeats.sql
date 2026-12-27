-- How an event repeats, or null for once. Its dates and times are those of the
-- first one; the app works out the rest (src/lib/events.js).
alter table public.events add column if not exists repeats text;
alter table public.events drop constraint if exists events_repeats_known;
alter table public.events add constraint events_repeats_known
  check (repeats in ('daily', 'weekly', 'monthly', 'yearly'));

-- With a countdown that starts on a date: how many days before the event that
-- is, so each time it repeats counts down as long. Null: from countdown_from,
-- then as soon as the one before is over.
alter table public.events add column if not exists countdown_days integer;
alter table public.events drop constraint if exists events_countdown_days_positive;
alter table public.events add constraint events_countdown_days_positive check (countdown_days >= 0);
