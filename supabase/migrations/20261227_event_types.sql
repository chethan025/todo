-- Event types: a colour, an icon and a card animation for a kind of event.
-- Rows without an owner are the app's own types: everyone can read them,
-- nobody can change them through the API. Everyone can also make their own.
create table if not exists public.event_types (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 40),
  -- Names the app knows (src/lib/eventTypes.js); one it doesn't know shows
  -- as its plainest choice, so a new one needs no migration.
  color text not null default 'indigo' check (color ~ '^[a-z]{2,20}$'),
  icon text not null default 'calendar' check (icon ~ '^[a-z]{2,20}$'),
  animation text not null default 'none' check (animation ~ '^[a-z]{2,20}$'),
  amount text not null default 'normal' check (amount ~ '^[a-z]{2,20}$'),
  plays text not null default 'always' check (plays ~ '^[a-z]{2,20}$'),
  card text not null default 'plain' check (card ~ '^[a-z]{2,20}$'),
  sort_order double precision,
  created_at timestamptz not null default now()
);

create index if not exists event_types_user_id_idx on public.event_types (user_id);

alter table public.event_types enable row level security;
drop policy if exists "Own and app types: read" on public.event_types;
create policy "Own and app types: read" on public.event_types
  for select to authenticated using (user_id = (select auth.uid()) or user_id is null);
drop policy if exists "Own types: add" on public.event_types;
create policy "Own types: add" on public.event_types
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Own types: change" on public.event_types;
create policy "Own types: change" on public.event_types
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Own types: delete" on public.event_types;
create policy "Own types: delete" on public.event_types
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.event_types from anon, authenticated;
grant select, insert, update, delete on public.event_types to authenticated;

-- An event without a type looks as it always has.
alter table public.events add column if not exists type_id uuid references public.event_types (id) on delete set null;
create index if not exists events_type_id_idx on public.events (type_id);

insert into public.event_types (id, user_id, name, color, icon, animation, amount, plays, card, sort_order) values
  ('e7e00000-0000-4000-8000-000000000001', null, 'Birthday',    'pink',   'cake',       'balloons',  'normal', 'always', 'tint',    1),
  ('e7e00000-0000-4000-8000-000000000002', null, 'Party',       'amber',  'gift',       'confetti',  'normal', 'always', 'plain',   2),
  ('e7e00000-0000-4000-8000-000000000003', null, 'Anniversary', 'red',    'heart',      'hearts',    'calm',   'always', 'tint',    3),
  ('e7e00000-0000-4000-8000-000000000004', null, 'Wedding',     'pink',   'ring',       'petals',    'normal', 'always', 'outline', 4),
  ('e7e00000-0000-4000-8000-000000000005', null, 'Festival',    'orange', 'sparkle',    'fireworks', 'normal', 'always', 'tint',    5),
  ('e7e00000-0000-4000-8000-000000000006', null, 'Winter',      'blue',   'snowflake',  'snow',      'normal', 'always', 'tint',    6),
  ('e7e00000-0000-4000-8000-000000000007', null, 'Trip',        'teal',   'plane',      'planes',    'normal', 'always', 'plain',   7),
  ('e7e00000-0000-4000-8000-000000000008', null, 'Concert',     'indigo', 'music',      'notes',     'normal', 'always', 'plain',   8),
  ('e7e00000-0000-4000-8000-000000000009', null, 'Deadline',    'red',    'flag',       'glow',      'normal', 'always', 'outline', 9),
  ('e7e00000-0000-4000-8000-00000000000a', null, 'Meeting',     'slate',  'users',      'none',      'normal', 'always', 'plain',   10),
  ('e7e00000-0000-4000-8000-00000000000b', null, 'Doomsday',    'red',    'skull',      'meteors',   'lively', 'always', 'tint',    11)
on conflict (id) do nothing;
