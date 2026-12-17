-- Adds "approved" to the todo statuses.
alter table public.scheduled_tasks drop constraint if exists scheduled_tasks_status_check;
alter table public.scheduled_tasks add constraint scheduled_tasks_status_check
  check (status is null or status in ('overview', 'discussion', 'build', 'test', 'debug', 'review', 'approved', 'ongoing', 'completed', 'launched'));
