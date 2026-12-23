-- An event's time runs from event_time to event_end_time, both optional. An
-- event over several days has the same hours on each.
alter table public.events add column if not exists event_end_time time;
