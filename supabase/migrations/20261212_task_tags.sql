-- Tags on todos (used for project todos), filterable and searchable.
alter table scheduled_tasks add column if not exists tags text[] not null default '{}';
create index if not exists scheduled_tasks_tags_idx on scheduled_tasks using gin (tags);
