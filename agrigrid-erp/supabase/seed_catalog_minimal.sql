-- Run this once if service_catalog_items is empty (blocks bulk bookings).
-- Verified on project yzjonylhygjiffcjxjfi: catalog count was 0, bookings count 9, villages 4 (Sonpur, etc.).

insert into public.service_catalog_items (
  id, organization_id, code, name, default_unit, default_rate_inr, requires_operator, requires_tractor
) values
  ('c1000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'TRACTOR_ROTAVATOR', 'Tractor + Rotavator', 'hour', 1000.00, true, true),
  ('c1000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'SEED_DRILL', 'Seed Drill', 'acre', 900.00, true, true),
  ('c1000001-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-111111111111', 'COMBINE', 'Combine Harvester', 'acre', 2000.00, true, false),
  ('c1000001-0000-4000-8000-000000000004', 'a1111111-1111-4111-8111-111111111111', 'STRAW_REAPER', 'Straw Reaper', 'acre', 1200.00, true, true),
  ('c1000001-0000-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111', 'SMALL_TOOL', 'Small Tools', 'day', 300.00, false, false)
on conflict (organization_id, code) do update set
  name = excluded.name,
  default_unit = excluded.default_unit,
  default_rate_inr = excluded.default_rate_inr,
  requires_operator = excluded.requires_operator,
  requires_tractor = excluded.requires_tractor,
  is_active = true;