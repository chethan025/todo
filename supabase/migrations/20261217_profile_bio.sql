-- A short bio on the profile page.
alter table public.profiles add column if not exists bio text;
