-- Allow the Neumorphism look as a saved theme.
alter table public.profiles drop constraint if exists profiles_look_check;
alter table public.profiles add constraint profiles_look_check
  check (look in ('planner', 'classic', 'stone', 'focus', 'glass', 'neumorphism'));
