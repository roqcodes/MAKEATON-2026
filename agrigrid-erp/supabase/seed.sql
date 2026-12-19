-- Dharti Agri Rentals development seed (fictional identities)
-- Run after migrations against a local or staging database.

insert into public.organizations (
  id, name, slug, timezone, bigha_district_label, bigha_to_acre_factor, gst_farm_hire_zero_rated
) values (
  'a1111111-1111-4111-8111-111111111111',
  'Dharti Agri Rentals',
  'dharti-agri',
  'Asia/Kolkata',
  'Indore (MP)',
  0.625,
  true
) on conflict do nothing;

insert into public.villages (organization_id, name, district, travel_minutes_from_yard) values
  ('a1111111-1111-4111-8111-111111111111', 'Bilawali', 'Indore', 35),
  ('a1111111-1111-4111-8111-111111111111', 'Rajoda', 'Indore', 42),
  ('a1111111-1111-4111-8111-111111111111', 'Jhalaria', 'Indore', 28),
  ('a1111111-1111-4111-8111-111111111111', 'Pipliyahans', 'Indore', 55),
  ('a1111111-1111-4111-8111-111111111111', 'Betma', 'Indore', 48)
on conflict do nothing;

insert into public.service_catalog_items (
  organization_id, code, name, default_unit, default_rate_inr, requires_operator, requires_tractor
) values
  ('a1111111-1111-4111-8111-111111111111', 'TRACTOR_ROTAVATOR', 'Tractor + Rotavator', 'hour', 1000.00, true, true),
  ('a1111111-1111-4111-8111-111111111111', 'SEED_DRILL', 'Seed Drill', 'acre', 900.00, true, true),
  ('a1111111-1111-4111-8111-111111111111', 'COMBINE', 'Combine Harvester', 'acre', 2000.00, true, false),
  ('a1111111-1111-4111-8111-111111111111', 'SMALL_TOOL', 'Small Tools', 'day', 300.00, false, false)
on conflict do nothing;

insert into public.assets (organization_id, kind, name, status, service_interval_hours, engine_hours) values
  ('a1111111-1111-4111-8111-111111111111', 'tractor', 'Tractor T-01', 'available', null, 4200),
  ('a1111111-1111-4111-8111-111111111111', 'tractor', 'Tractor T-03', 'allocated', null, 3980),
  ('a1111111-1111-4111-8111-111111111111', 'harvester', 'Combine C-01', 'in_service', 80, 1560),
  ('a1111111-1111-4111-8111-111111111111', 'harvester', 'Combine C-02', 'maintenance', 80, 1642),
  ('a1111111-1111-4111-8111-111111111111', 'tool', 'Battery Sprayer BP-12', 'available', null, 0)
on conflict do nothing;

insert into public.customers (organization_id, kind, display_name, phone, village_id, language_preference)
select
  'a1111111-1111-4111-8111-111111111111',
  'farmer',
  name,
  phone,
  (select id from public.villages where name = village and organization_id = 'a1111111-1111-4111-8111-111111111111' limit 1),
  'hi'
from (values
  ('Rajesh Patidar', '9826012345', 'Bilawali'),
  ('Meena Solanki', '9826023456', 'Jhalaria'),
  ('Vijay Kumar', '9826034567', 'Rajoda')
) as v(name, phone, village)
on conflict do nothing;