-- Adds "planned" to the todo statuses and renames "build" → "building"
-- and "test" → "testing" (existing todos move along).
alter table public.scheduled_tasks drop constraint if exists scheduled_tasks_status_check;

update public.scheduled_tasks set status = 'building' where status = 'build';
update public.scheduled_tasks set status = 'testing' where status = 'test';

alter table public.scheduled_tasks add constraint scheduled_tasks_status_check
  check (status is null or status in ('planned', 'overview', 'discussion', 'building', 'testing', 'debug', 'review', 'approved', 'ongoing', 'completed', 'launched'));
