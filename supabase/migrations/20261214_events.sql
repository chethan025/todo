-- Events with a countdown. The countdown runs from countdown_from until the
-- event (event_date, at event_time if given, otherwise the start of the day).
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  description text,
  event_date date not null,
  event_time time,
  countdown_from timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists events_event_date_idx on events (event_date);

-- Dated notes on an event (like task_notes). Deleted with the event.
create table if not exists event_notes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  note_date date not null default current_date,
  pinned boolean not null default false,
  sort_order double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists event_notes_event_id_idx on event_notes (event_id);

grant select, insert, update, delete on events, event_notes to anon, authenticated;
