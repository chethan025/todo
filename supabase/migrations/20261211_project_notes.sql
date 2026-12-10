-- Dated notes on a project (shown above "New todo"). Deleted with the project.
create table if not exists project_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  note_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_notes_project_id_idx on project_notes (project_id);

grant select, insert, update, delete on project_notes to anon, authenticated;
