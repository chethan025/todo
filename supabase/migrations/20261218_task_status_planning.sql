-- Renames the "planned" status to "planning" (existing todos move along).
alter table public.scheduled_tasks drop constraint if exists scheduled_tasks_status_check;

update public.scheduled_tasks set status = 'planning' where status = 'planned';

alter table public.scheduled_tasks add constraint scheduled_tasks_status_check
  check (status is null or status in ('planning', 'overview', 'discussion', 'building', 'testing', 'debug', 'review', 'approved', 'ongoing', 'completed', 'launched'));
