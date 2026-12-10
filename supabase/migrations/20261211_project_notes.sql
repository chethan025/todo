-- Notes on a project (shown above "New todo"): a title, optional details.
-- Deleted with the project.
create table if not exists project_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  details text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_notes_project_id_idx on project_notes (project_id);

grant select, insert, update, delete on project_notes to anon, authenticated;
