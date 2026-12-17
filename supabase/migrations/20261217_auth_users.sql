-- Invite-only sign-in with per-user data.
--
-- * profiles: one row per user (the "users" table), created automatically
--   when someone accepts an invite. Holds the name and quotes shown on the
--   dashboard.
-- * Every table gets user_id (defaults to the signed-in user) and row-level
--   security: people only see and change their own rows. The anon role
--   (logged-out visitors) gets nothing.
-- * The first account created claims all rows that existed before this
--   migration (they have no owner yet).
-- * Sign-up is switched off in the Auth settings; people are invited from
--   Supabase → Authentication → Users → Invite user.

/* ---------- Users ---------- */

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  quotes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Own profile: read" on public.profiles;
create policy "Own profile: read" on public.profiles
  for select to authenticated using (id = auth.uid());
drop policy if exists "Own profile: update" on public.profiles;
create policy "Own profile: update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

/* ---------- Owner column on every table ---------- */

do $$
declare t text;
begin
  foreach t in array array['daily_routines', 'daily_routine_history', 'scheduled_tasks', 'projects',
                           'todos', 'task_notes', 'project_notes', 'events', 'event_notes']
  loop
    execute format('alter table public.%I add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete cascade', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_id_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Own rows" on public.%I', t);
    execute format('create policy "Own rows" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

/* ---------- New users ---------- */

-- Makes the profile row; the very first user also gets every row that has
-- no owner yet (the data from before sign-in existed).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t text;
  first_user boolean := not exists (select 1 from public.profiles);
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  if first_user then
    foreach t in array array['daily_routines', 'daily_routine_history', 'scheduled_tasks', 'projects',
                             'todos', 'task_notes', 'project_notes', 'events', 'event_notes']
    loop
      execute format('update public.%I set user_id = $1 where user_id is null', t) using new.id;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

/* ---------- Daily reset ---------- */

-- Keeps each routine's owner in its history rows.
create or replace function public.reset_daily_routines() returns void
language plpgsql as $$
begin
  insert into daily_routine_history (
    routine_id, user_id, title, note, next_day_reminder, start_time, end_time, completed, log_date
  )
  select
    id, user_id, title, note, next_day_reminder, "start-time", "end-time", completed,
    (current_timestamp + interval '5 hours 30 minutes')::date
  from daily_routines;

  update daily_routines
  set completed = false, last_completed_date = null, note = null, next_day_reminder = null;
end;
$$;

revoke execute on function public.reset_daily_routines() from public, anon, authenticated;
