-- The app's theme ("look"), saved on the profile so it follows you to
-- every device. Null means no choice yet (the app uses its default, or the
-- choice remembered in that browser).
alter table public.profiles add column if not exists look text
  check (look in ('planner', 'classic'));
