-- Drag-to-reorder for project todos and project notes, and pinned notes.
-- sort_order is set when an item is dragged; items never dragged have null.
alter table scheduled_tasks add column if not exists sort_order double precision;
alter table project_notes add column if not exists sort_order double precision;
alter table project_notes add column if not exists pinned boolean not null default false;
