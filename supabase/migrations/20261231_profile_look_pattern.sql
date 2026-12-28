-- Allow the Tiles look, and any later one: a look is a short lowercase name,
-- with its kind after a dash ("tiles", "cozy-tea"). The app ignores names it
-- doesn't know, so a new theme no longer needs a migration.
alter table public.profiles drop constraint if exists profiles_look_check;
alter table public.profiles add constraint profiles_look_check
  check (look ~ '^[a-z]{2,20}(-[a-z]{2,20})?$');
