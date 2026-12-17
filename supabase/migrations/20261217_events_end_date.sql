-- Events can span several days: event_date is the first day, end_date the
-- last (null for a one-day event), like scheduled tasks.
alter table public.events add column if not exists end_date date;
alter table public.events drop constraint if exists events_end_after_start;
alter table public.events add constraint events_end_after_start
  check (end_date is null or end_date >= event_date);
