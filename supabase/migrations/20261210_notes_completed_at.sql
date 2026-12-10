-- 1) When a task or reminder was completed. Set by the database whenever
--    "completed" turns true, cleared when it turns false, so every client
--    gets it right.
alter table scheduled_tasks add column if not exists completed_at timestamptz;
alter table todos add column if not exists completed_at timestamptz;

create or replace function set_completed_at() returns trigger
language plpgsql as $$
begin
  if new.completed is true then
    if tg_op = 'INSERT' or old.completed is distinct from true then
      new.completed_at := coalesce(new.completed_at, now());
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists scheduled_tasks_completed_at on scheduled_tasks;
create trigger scheduled_tasks_completed_at
  before insert or update of completed on scheduled_tasks
  for each row execute function set_completed_at();

drop trigger if exists todos_completed_at on todos;
create trigger todos_completed_at
  before insert or update of completed on todos
  for each row execute function set_completed_at();

-- 2) Dated notes on a task (used for project todos). Deleted with the task.
create table if not exists task_notes (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references scheduled_tasks(id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  note_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists task_notes_task_id_idx on task_notes (task_id);
