-- An optional time for a task: when it happens on a one-day task, when it's
-- due on one that runs over several days. null = no time. Same type as
-- events.event_time (the user's own clock, no time zone).
alter table public.scheduled_tasks add column if not exists task_time time;
