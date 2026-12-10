-- Projects: folders of todos. A project todo is a row in scheduled_tasks
-- with project_id set, so dated project todos show up in Today/Scheduled.
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  description text,
  starred boolean not null default false,
  created_at timestamptz not null default now()
);

alter table scheduled_tasks
  add column if not exists project_id uuid references projects(id) on delete cascade,
  add column if not exists due_date date;

-- Project todos may have no date (or range) at all.
alter table scheduled_tasks alter column date drop not null;

-- A range end needs a start.
alter table scheduled_tasks
  add constraint scheduled_tasks_end_needs_start
  check (end_date is null or date is not null);

create index if not exists scheduled_tasks_project_id_idx on scheduled_tasks (project_id);
