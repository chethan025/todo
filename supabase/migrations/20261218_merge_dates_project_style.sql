-- One "start → due" span per task instead of separate "todo dates" and a
-- "due date". A task's range now runs from its start (date) to its due
-- date; end_date is kept as a copy of the due date (or the start, for a
-- one-day task) so "which tasks cover this day" queries stay simple.
--
-- Existing ranges: the later of the old range end and due date becomes
-- the due date.
update public.scheduled_tasks
set due_date = greatest(coalesce(due_date, end_date), end_date)
where date is not null and end_date is not null and end_date > date;

update public.scheduled_tasks
set end_date = case
  when date is null then null
  when due_date is not null and due_date >= date then due_date
  else date
end;

-- Projects get a colour and an icon so they're easy to tell apart.
alter table public.projects
  add column if not exists color text,
  add column if not exists icon text;
