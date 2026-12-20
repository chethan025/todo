-- Standalone notes (the Notes page): a title and optional details, like
-- project notes but not tied to a project. Each person sees only their own.
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  details text,
  pinned boolean not null default false,
  sort_order double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_user_id_idx on public.notes (user_id);

alter table public.notes enable row level security;
drop policy if exists "Own rows" on public.notes;
create policy "Own rows" on public.notes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;
