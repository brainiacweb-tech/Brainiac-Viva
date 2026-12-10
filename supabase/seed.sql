-- Seed data (safe to re-run). Demo project + demo room are added in the M2/M3 seed script
-- because they need a real auth user to own them.
insert into public.institutions (name, country) values
  ('Kwame Nkrumah University of Science and Technology (KNUST)', 'Ghana'),
  ('University of Ghana', 'Ghana'),
  ('University of Cape Coast', 'Ghana'),
  ('University of Education, Winneba', 'Ghana'),
  ('University for Development Studies', 'Ghana'),
  ('University of Mines and Technology', 'Ghana'),
  ('University of Health and Allied Sciences', 'Ghana'),
  ('University of Energy and Natural Resources', 'Ghana'),
  ('Ghana Communication Technology University', 'Ghana'),
  ('Ashesi University', 'Ghana'),
  ('Accra Technical University', 'Ghana'),
  ('Kumasi Technical University', 'Ghana'),
  ('Takoradi Technical University', 'Ghana'),
  ('Ho Technical University', 'Ghana'),
  ('Koforidua Technical University', 'Ghana'),
  ('Valley View University', 'Ghana'),
  ('Central University', 'Ghana')
on conflict (name) do nothing;
