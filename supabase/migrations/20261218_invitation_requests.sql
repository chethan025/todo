-- Requests for an invitation, sent from the landing page by people who
-- aren't signed in. Logged-out visitors may only add a request: nobody can
-- read, change or delete requests through the app's API. Review them in
-- Supabase → Table editor → invitation_requests, then invite from
-- Authentication → Users → Invite user.
create table if not exists public.invitation_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message text check (message is null or char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'invited', 'declined')),
  created_at timestamptz not null default now()
);

-- One open request per address.
create unique index if not exists invitation_requests_pending_email_idx
  on public.invitation_requests (lower(email)) where status = 'pending';

alter table public.invitation_requests enable row level security;

drop policy if exists "Anyone can request an invitation" on public.invitation_requests;
create policy "Anyone can request an invitation" on public.invitation_requests
  for insert to anon, authenticated
  with check (status = 'pending');

revoke all on public.invitation_requests from anon, authenticated;
grant insert (name, email, message) on public.invitation_requests to anon, authenticated;
