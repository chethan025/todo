-- Let a scheduled task cover a range of days: "date" is the first day,
-- "end_date" the last. A null end_date means a single-day task (date only),
-- so clients that don't send end_date keep working.
alter table scheduled_tasks add column if not exists end_date date;

update scheduled_tasks set end_date = date where end_date is null;

alter table scheduled_tasks
  add constraint scheduled_tasks_end_date_after_start
  check (end_date is null or end_date >= date);
