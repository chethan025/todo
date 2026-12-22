-- The Neumorphism look is now called Relief, and Clay is new.
-- Profiles that saved the old name (and a colour picked for it) move over.
alter table public.profiles drop constraint if exists profiles_look_check;
update public.profiles set look = 'relief' where look = 'neumorphism';
update public.profiles
  set accents = (accents - 'neumorphism') || jsonb_build_object('relief', accents -> 'neumorphism')
  where accents ? 'neumorphism';
alter table public.profiles add constraint profiles_look_check
  check (look in ('planner', 'classic', 'stone', 'focus', 'glass', 'relief', 'clay'));
