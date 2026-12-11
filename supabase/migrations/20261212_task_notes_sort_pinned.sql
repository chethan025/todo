-- Drag-to-reorder and pinning for the notes inside a todo.
alter table task_notes add column if not exists sort_order double precision;
alter table task_notes add column if not exists pinned boolean not null default false;
