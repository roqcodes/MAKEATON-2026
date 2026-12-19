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
  ('a1111111-1111-4111-8111-111111111111', 'STRAW_REAPER', 'Straw Reaper', 'acre', 1200.00, true, true),
  ('a1111111-1111-4111-8111-111111111111', 'SMALL_TOOL', 'Small Tools', 'day', 300.00, false, false)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Fleet seed: 8 tractors, 5 seed drills, 2 combines, 2 straw reapers + tools
-- ---------------------------------------------------------------------------

-- 8 Tractors
insert into public.assets (
  id, organization_id, kind, category, name, registration_no, status,
  engine_hours, last_service_engine_hours, service_interval_hours, make_model, year_of_purchase
) values
  ('b1000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-01', 'MP-09-TR-1001', 'available', 4200, 4050, 250, 'Mahindra 575 DI XP Plus', 2022),
  ('b1000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-02', 'MP-09-TR-1002', 'available', 3110, 2900, 250, 'Swaraj 744 FE', 2023),
  ('b1000001-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-03', 'MP-09-TR-1003', 'allocated', 3980, 3720, 250, 'John Deere 5310', 2021),
  ('b1000001-0000-4000-8000-000000000004', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-04', 'MP-09-TR-1004', 'in_service', 2640, 2500, 250, 'Mahindra Arjun 555', 2023),
  ('b1000001-0000-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-05', 'MP-09-TR-1005', 'available', 1890, 1750, 250, 'Eicher 551 Hydromatic', 2024),
  ('b1000001-0000-4000-8000-000000000006', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-06', 'MP-09-TR-1006', 'maintenance', 4510, 4250, 250, 'Sonalika DI 750 III', 2021),
  ('b1000001-0000-4000-8000-000000000007', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-07', 'MP-09-TR-1007', 'available', 2120, 2000, 250, 'New Holland 3630 TX', 2023),
  ('b1000001-0000-4000-8000-000000000008', 'a1111111-1111-4111-8111-111111111111', 'tractor', 'tractor', 'Tractor T-08', 'MP-09-TR-1008', 'breakdown', 3490, 3300, 250, 'Massey Ferguson 241 DI', 2022)
on conflict do nothing;

-- 2 Combines
insert into public.assets (
  id, organization_id, kind, category, name, registration_no, status,
  engine_hours, last_service_engine_hours, service_interval_hours, make_model, year_of_purchase
) values
  ('b2000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'harvester', 'combine', 'Combine C-01', 'MP-09-CH-2001', 'in_service', 1560, 1520, 80, 'Kartar 4000', 2022),
  ('b2000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'harvester', 'combine', 'Combine C-02', 'MP-09-CH-2002', 'maintenance', 1642, 1560, 80, 'Preet 987', 2021)
on conflict do nothing;

-- 2 Straw Reapers
insert into public.assets (
  id, organization_id, kind, category, name, registration_no, status,
  engine_hours, last_service_engine_hours, service_interval_hours, make_model, year_of_purchase
) values
  ('b3000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'harvester', 'straw_reaper', 'Straw Reaper SR-01', 'MP-09-SR-3001', 'available', 620, 560, 100, 'Dashmesh 567', 2023),
  ('b3000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'harvester', 'straw_reaper', 'Straw Reaper SR-02', 'MP-09-SR-3002', 'available', 485, 400, 100, 'Vishal 57', 2024)
on conflict do nothing;

-- 5 Seed Drills (implements)
insert into public.assets (
  id, organization_id, kind, category, name, registration_no, status, make_model, year_of_purchase
) values
  ('b4000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'implement', 'seed_drill', 'Seed Drill SD-01', 'IMP-SD-01', 'available', 'Shaktiman 9-Tyne', 2022),
  ('b4000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'implement', 'seed_drill', 'Seed Drill SD-02', 'IMP-SD-02', 'allocated', 'Fieldking 11-Tyne', 2023),
  ('b4000001-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-111111111111', 'implement', 'seed_drill', 'Seed Drill SD-03', 'IMP-SD-03', 'available', 'Dasmesh 9-Tyne', 2023),
  ('b4000001-0000-4000-8000-000000000004', 'a1111111-1111-4111-8111-111111111111', 'implement', 'seed_drill', 'Seed Drill SD-04', 'IMP-SD-04', 'available', 'Mahindra Zero-Till', 2024),
  ('b4000001-0000-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111', 'implement', 'seed_drill', 'Seed Drill SD-05', 'IMP-SD-05', 'available', 'Landforce 11-Tyne', 2024)
on conflict do nothing;

-- Small Tools
insert into public.assets (
  id, organization_id, kind, category, sku, name, status, qty_total, qty_available, daily_rate_inr, deposit_inr
) values
  ('b5000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'tool', 'sprayer', 'TL-BSP-16L', 'Battery Sprayer 16L', 'available', 12, 9, 250.00, 1000.00),
  ('b5000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'tool', 'sprayer', 'TL-PSP-HTP', 'Power Sprayer HTP', 'available', 6, 5, 450.00, 2000.00),
  ('b5000001-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-111111111111', 'tool', 'pump', 'TL-WPM-3HP', 'Submersible Water Pump 3HP', 'available', 5, 4, 400.00, 2500.00),
  ('b5000001-0000-4000-8000-000000000004', 'a1111111-1111-4111-8111-111111111111', 'tool', 'pump', 'TL-DWP-5HP', 'Dewatering Diesel Pump 5HP', 'available', 4, 2, 600.00, 3000.00)
on conflict do nothing;

-- Spare Parts
insert into public.spare_parts (id, organization_id, sku, name, quantity_on_hand, reorder_level) values
  ('c1000001-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'SP-FIL-OIL', 'Engine Oil Filter (Heavy Duty)', 6, 8),
  ('c1000001-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'SP-OIL-15W40', 'Diesel Engine Oil 15W-40 (L)', 48, 25),
  ('c1000001-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-111111111111', 'SP-BLT-V68', 'Combine V-Belt B-68', 2, 4),
  ('c1000001-0000-4000-8000-000000000004', 'a1111111-1111-4111-8111-111111111111', 'SP-TYN-SD', 'Seed Drill Steel Tyne', 14, 10),
  ('c1000001-0000-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111', 'SP-NOZ-SPR', 'Brass Sprayer Nozzle', 3, 10)
on conflict do nothing;

-- Maintenance Schedules (Combine C-02 & Tractor T-03 & T-06 overdue)
insert into public.maintenance_schedules (organization_id, asset_id, interval_engine_hours, last_service_engine_hours, task_name) values
  ('a1111111-1111-4111-8111-111111111111', 'b2000001-0000-4000-8000-000000000002', 80, 1560, '80-hr Combine Hydraulic & Belt Service'),
  ('a1111111-1111-4111-8111-111111111111', 'b2000001-0000-4000-8000-000000000001', 80, 1520, '80-hr Combine Hydraulic & Belt Service'),
  ('a1111111-1111-4111-8111-111111111111', 'b1000001-0000-4000-8000-000000000003', 250, 3720, '250-hr Tractor Engine Oil & Filter'),
  ('a1111111-1111-4111-8111-111111111111', 'b1000001-0000-4000-8000-000000000006', 250, 4250, '250-hr Tractor Engine Oil & Filter'),
  ('a1111111-1111-4111-8111-111111111111', 'b1000001-0000-4000-8000-000000000001', 250, 4050, '250-hr Tractor Engine Oil & Filter')
on conflict do nothing;

-- Breakdown incident on Tractor T-08 + notification
insert into public.breakdown_incidents (
  id, organization_id, asset_id, severity, status, description, mechanic_notified_at
) values (
  'd1000001-0000-4000-8000-000000000001',
  'a1111111-1111-4111-8111-111111111111',
  'b1000001-0000-4000-8000-000000000008',
  'high',
  'open',
  'Hydraulic lift valve leakage reported near Rajoda field during Kharif ploughing.',
  now()
) on conflict do nothing;

insert into public.notifications (organization_id, channel, title, body) values (
  'a1111111-1111-4111-8111-111111111111',
  'in_app',
  'Mechanic Alert: Tractor T-08 DOWN (High)',
  'Hydraulic lift valve leakage reported near Rajoda field during Kharif ploughing.'
) on conflict do nothing;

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
