-- Allow the Cozy looks as saved themes, one value per kind: "cozy-scarf",
-- "cozy-cabin", "cozy-tea", "cozy-lantern". Any "cozy-<name>" is accepted, so
-- a new kind needs no migration (the app ignores names it doesn't know).
alter table public.profiles drop constraint if exists profiles_look_check;
alter table public.profiles add constraint profiles_look_check
  check (look in ('planner', 'classic', 'stone', 'focus', 'glass', 'relief', 'clay') or look ~ '^cozy-[a-z]{2,20}$');
