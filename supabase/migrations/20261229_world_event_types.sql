-- Three more of the app's own event types (see 20261227_event_types.sql).
insert into public.event_types (id, user_id, name, color, icon, animation, amount, plays, card, sort_order) values
  ('e7e00000-0000-4000-8000-00000000000f', null, 'Dune',        'amber',  'dunes',   'sandworm',    'normal', 'always', 'desert',  15),
  ('e7e00000-0000-4000-8000-000000000010', null, 'Halloween',   'orange', 'pumpkin', 'haunted',     'normal', 'always', 'haunted', 16),
  ('e7e00000-0000-4000-8000-000000000011', null, 'Secret Wars', 'red',    'planet',  'battleworld', 'normal', 'always', 'incursion', 17)
on conflict (id) do nothing;
