-- Three more of the app's own event types (see 20261227_event_types.sql).
insert into public.event_types (id, user_id, name, color, icon, animation, amount, plays, card, sort_order) values
  ('e7e00000-0000-4000-8000-00000000000c', null, 'Christmas', 'red',   'tree',   'lights',   'normal', 'always', 'evergreen', 12),
  ('e7e00000-0000-4000-8000-00000000000d', null, 'New Year',  'amber', 'flute',  'sparkler', 'normal', 'always', 'midnight',  13),
  ('e7e00000-0000-4000-8000-00000000000e', null, 'Salary',    'green', 'wallet', 'coins',    'normal', 'always', 'banknote',  14)
on conflict (id) do nothing;
