-- A fourth theme, "focus", for profiles.look.
alter table public.profiles drop constraint if exists profiles_look_check;
alter table public.profiles add constraint profiles_look_check
  check (look in ('planner', 'classic', 'stone', 'focus'));
