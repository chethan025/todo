-- The app's first four tables, which were made by hand in Supabase before
-- there were migrations. With this file a new database can be built by running
-- every migration in order. On the live database it changes nothing: the
-- tables are already there.
--
-- Columns added by later migrations are left to them, except end_date, which
-- 20261210_projects.sql needs before the migration that adds it has run.

-- Tasks: scheduled ones and project todos.
create table if not exists public.scheduled_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  end_date date,
  completed boolean default false,
  note text,
  created_at timestamp default now()
);

-- Reminders: things to do without a date.
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  completed boolean default false,
  note text,
  created_at timestamp default now()
);

-- Daily routines. note and next_day_reminder ("for tomorrow") are the day's
-- own: reset_daily_routines() moves them to the history each night.
create table if not exists public.daily_routines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  completed boolean default false,
  last_completed_date date,
  note text,
  next_day_reminder text,
  "start-time" time,
  "end-time" time,
  created_at timestamp default now()
);

-- One row per routine per day, written by reset_daily_routines().
create table if not exists public.daily_routine_history (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid,
  title text,
  note text,
  next_day_reminder text,
  start_time time,
  end_time time,
  completed boolean,
  log_date date,
  created_at timestamp default now()
);
