-- A task's time runs from task_time to task_end_time, both optional. On a
-- one-day task they are that day's hours; on a longer one, the start time on
-- its first day and the due time on its last.
alter table public.scheduled_tasks add column if not exists task_end_time time;

-- Until now a longer task's only time was when it's due.
update public.scheduled_tasks
set task_end_time = task_time, task_time = null
where due_date > date and task_time is not null and task_end_time is null;
