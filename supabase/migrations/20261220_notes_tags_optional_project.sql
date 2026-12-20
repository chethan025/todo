-- The Notes page: every note lives in project_notes. A note can belong to
-- a project or to none (project_id null), and has tags (stored like todo
-- tags: lowercase, no "#").
alter table public.project_notes alter column project_id drop not null;
alter table public.project_notes add column if not exists tags text[] not null default '{}';
