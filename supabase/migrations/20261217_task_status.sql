-- A workflow status for todos (null = none).
alter table public.scheduled_tasks add column if not exists status text;
alter table public.scheduled_tasks drop constraint if exists scheduled_tasks_status_check;
alter table public.scheduled_tasks add constraint scheduled_tasks_status_check
  check (status is null or status in ('overview', 'build', 'test', 'debug', 'review', 'ongoing', 'completed', 'launched'));
