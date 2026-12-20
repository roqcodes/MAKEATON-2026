-- =============================================================================
-- AgriGrid bulk operational seed (~100 rows per transactional table)
-- Prerequisite: org must exist (seed.sql). Catalog is inserted below if missing.
-- Uses whatever villages/assets/operators already exist in the project.
-- Safe to re-run: deterministic UUIDs + ON CONFLICT upserts where noted.
--
-- How to run (Supabase SQL editor or psql):
--   \i supabase/seed.sql
--   \i supabase/seed_bulk_operational_100.sql
--
-- Bulk row ids use pg_temp._seed_uuid(<table_code>, <n>) for n = 1..100.
-- Main codes: 10 customers, 11 fields, 12 enquiries, 13 bookings, 20 work_orders,
-- 37 invoices, 39 payments, 28 tool_rentals, 34 breakdowns, 50 notifications.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- Helpers (session-scoped)
-- ---------------------------------------------------------------------------

create or replace function pg_temp._seed_uuid(tbl integer, n integer)
returns uuid
language sql
immutable
as $$
  select (
    'f2000001-'
    || lpad(to_hex(tbl), 4, '0')
    || '-4000-8000-'
    || lpad(to_hex(n), 12, '0')
  )::uuid;
$$;

-- Dharti org (from seed.sql)
-- a1111111-1111-4111-8111-111111111111

-- ---------------------------------------------------------------------------
-- Prerequisites (your project had 0 service_catalog_items — bookings need these)
-- ---------------------------------------------------------------------------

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
) on conflict (id) do nothing;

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

-- ---------------------------------------------------------------------------
-- Reference expansion (operators, farmer groups, spare SKUs, extra tractors)
-- ---------------------------------------------------------------------------

insert into public.operators (
  id,
  organization_id,
  display_name,
  phone,
  hourly_rate_inr,
  skills,
  home_village_id
)
select
  pg_temp._seed_uuid(1, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'Operator ' || lpad(g.i::text, 2, '0'),
  '98110' || lpad(g.i::text, 5, '0'),
  180.00 + (g.i % 7) * 10,
  array['tractor', 'harvest']::text[],
  v.id
from generate_series(1, 25) as g(i)
cross join lateral (
  select id
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
on conflict (id) do nothing;

-- Table code 201 = farmer_groups (not 2 — collides with legacy operator ids from early seed drafts)
insert into public.farmer_groups (id, organization_id, name, village_id, leader_name, agreed_discount_bps)
select
  pg_temp._seed_uuid(201, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  v.name || ' Bulk Group ' || g.i,
  v.id,
  'Leader ' || g.i,
  (g.i % 5) * 100
from generate_series(1, 10) as g(i)
cross join lateral (
  select id, name
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
on conflict (id) do update set
  name = excluded.name,
  village_id = excluded.village_id,
  leader_name = excluded.leader_name,
  agreed_discount_bps = excluded.agreed_discount_bps;

-- Optional: only when migration 20261220140000_farmer_group_villages.sql is applied
do $farmer_group_villages$
begin
  if to_regclass('public.farmer_group_villages') is not null then
    insert into public.farmer_group_villages (organization_id, farmer_group_id, village_id)
    select
      'a1111111-1111-4111-8111-111111111111'::uuid,
      fg.id,
      fg.village_id
    from public.farmer_groups fg
    where fg.organization_id = 'a1111111-1111-4111-8111-111111111111'
      and fg.id in (
        select pg_temp._seed_uuid(201, n) from generate_series(1, 10) as g(n)
      )
      and fg.village_id is not null
    on conflict (farmer_group_id, village_id) do nothing;
  end if;
end
$farmer_group_villages$;

insert into public.spare_parts (id, organization_id, sku, name, quantity_on_hand, reorder_level)
select
  pg_temp._seed_uuid(3, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'SP-BULK-' || lpad(g.i::text, 3, '0'),
  'Bulk spare part #' || g.i,
  5 + (g.i % 40),
  8
from generate_series(1, 30) as g(i)
on conflict (id) do nothing;

insert into public.assets (
  id,
  organization_id,
  kind,
  category,
  name,
  registration_no,
  status,
  engine_hours,
  last_service_engine_hours,
  service_interval_hours,
  make_model,
  year_of_purchase
)
select
  pg_temp._seed_uuid(4, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'tractor'::public.asset_kind,
  'tractor',
  'Tractor T-B' || lpad(g.i::text, 2, '0'),
  'MP-09-TR-B' || lpad(g.i::text, 3, '0'),
  (array['available', 'available', 'allocated', 'in_service', 'maintenance']::public.asset_status[])[1 + (g.i % 5)],
  1000 + g.i * 37,
  900 + g.i * 37,
  250,
  'Fleet bulk unit ' || g.i,
  2019 + (g.i % 6)
from generate_series(1, 12) as g(i)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Customers & fields (100 each)
-- ---------------------------------------------------------------------------

insert into public.customers (
  id,
  organization_id,
  kind,
  display_name,
  phone,
  email,
  village_id,
  farmer_group_id,
  language_preference
)
select
  pg_temp._seed_uuid(10, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  case when g.i % 15 = 0 then 'commercial'::public.customer_kind else 'farmer'::public.customer_kind end,
  (array['Rajesh', 'Meena', 'Vijay', 'Suresh', 'Kavita', 'Ramesh', 'Priya', 'Amit', 'Sunita', 'Deepak'])[1 + (g.i % 10)]
    || ' '
    || (array['Patidar', 'Solanki', 'Kumar', 'Sharma', 'Yadav', 'Jain', 'Verma', 'Malviya'])[1 + (g.i % 8)],
  '9827' || lpad(g.i::text, 6, '0'),
  'farmer' || g.i || '@agrigrid.dev',
  v.id,
  case when g.i % 3 = 0 then pg_temp._seed_uuid(201, ((g.i - 1) % 10) + 1) else null end,
  case when g.i % 4 = 0 then 'en' else 'hi' end
from generate_series(1, 100) as g(i)
cross join lateral (
  select id
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
on conflict (id) do nothing;

insert into public.fields (
  id,
  organization_id,
  customer_id,
  village_id,
  label,
  area_acres,
  entered_unit,
  entered_value,
  bigha_factor_used,
  crop_season
)
select
  pg_temp._seed_uuid(11, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  pg_temp._seed_uuid(10, g.i),
  v.id,
  'Plot ' || chr(64 + ((g.i - 1) % 26) + 1) || '-' || g.i,
  round((2.5 + (g.i % 17) * 0.35)::numeric, 4),
  'bigha',
  round((4 + (g.i % 12))::numeric, 4),
  0.625,
  case when g.i % 2 = 0 then 'Soybean Kharif 2026' else 'Wheat Rabi 2026' end
from generate_series(1, 100) as g(i)
cross join lateral (
  select id
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
on conflict (id) do nothing;

do $assert_bulk_customers$
begin
  if (
    select count(*)
    from public.customers
    where organization_id = 'a1111111-1111-4111-8111-111111111111'
      and id in (select pg_temp._seed_uuid(10, n) from generate_series(1, 100) n)
  ) < 100 then
    raise exception
      'Expected 100 bulk customers. Live DB has % villages; village offset must wrap with that count (not a hardcoded 5).',
      (select count(*) from public.villages where organization_id = 'a1111111-1111-4111-8111-111111111111');
  end if;
end
$assert_bulk_customers$;

-- ---------------------------------------------------------------------------
-- Demand intake (100 enquiries + 100 communication records)
-- ---------------------------------------------------------------------------

insert into public.enquiries (
  id,
  organization_id,
  channel,
  status,
  customer_id,
  phone,
  village_id,
  requested_service,
  preferred_date,
  notes
)
select
  pg_temp._seed_uuid(12, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  (array['phone', 'whatsapp', 'missed_call', 'walk_in', 'mobile_app']::public.enquiry_channel[])[1 + (g.i % 5)],
  (array['open', 'qualified', 'converted', 'lost']::public.enquiry_status[])[1 + (g.i % 4)],
  pg_temp._seed_uuid(10, g.i),
  '9827' || lpad(g.i::text, 6, '0'),
  v.id,
  (array['Rotavator', 'Seed drill', 'Combine', 'Straw reaper', 'Sprayer rental'])[1 + (g.i % 5)],
  date '2026-03-01' + ((g.i % 28) * interval '1 day'),
  'Bulk seed enquiry #' || g.i
from generate_series(1, 100) as g(i)
cross join lateral (
  select id
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Bookings pipeline (100 bookings + history, quotes, confirmations, resources)
-- ---------------------------------------------------------------------------

insert into public.bookings (
  id,
  organization_id,
  booking_no,
  customer_id,
  field_id,
  village_id,
  service_catalog_item_id,
  status,
  pricing_unit,
  agreed_rate_inr,
  estimated_quantity,
  season,
  scheduled_start,
  scheduled_end,
  travel_buffer_minutes,
  enquiry_id,
  notes,
  confirmed_at
)
select
  pg_temp._seed_uuid(13, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'AG-B' || lpad(g.i::text, 4, '0'),
  pg_temp._seed_uuid(10, g.i),
  pg_temp._seed_uuid(11, g.i),
  v.id,
  svc.id,
  (array[
    'draft', 'quoted', 'confirmed', 'queued', 'scheduled',
    'in_service', 'completed', 'completed', 'cancelled', 'no_show'
  ]::public.booking_status[])[1 + (g.i % 10)],
  svc.default_unit,
  svc.default_rate_inr,
  round((3 + (g.i % 9) * 0.5)::numeric, 4),
  case when g.i % 2 = 0 then 'Kharif 2026' else 'Rabi 2026' end,
  timestamptz '2026-03-01 06:00:00+05:30' + (g.i * interval '5 hours'),
  timestamptz '2026-03-01 06:00:00+05:30' + (g.i * interval '5 hours') + interval '4 hours',
  15 + (g.i % 3) * 5,
  pg_temp._seed_uuid(12, g.i),
  'Bulk booking row ' || g.i,
  case when g.i % 10 >= 2 then timestamptz '2026-02-20 10:00:00+05:30' + (g.i * interval '1 hour') else null end
from generate_series(1, 100) as g(i)
cross join lateral (
  select id
  from public.villages
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.villages vv
      where vv.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) v
inner join lateral (
  select id, default_unit, default_rate_inr
  from public.service_catalog_items
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by code
  offset (g.i - 1) % greatest(
    1,
  (select count(*)::integer from public.service_catalog_items sci
    where sci.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) svc on true
on conflict (id) do update set
  status = excluded.status,
  scheduled_start = excluded.scheduled_start,
  scheduled_end = excluded.scheduled_end,
  notes = excluded.notes;

do $assert_bulk_bookings$
begin
  if not exists (
    select 1
    from public.bookings
    where id = pg_temp._seed_uuid(13, 1)
      and organization_id = 'a1111111-1111-4111-8111-111111111111'
  ) then
    raise exception
      'Bulk bookings did not insert. Ensure service_catalog_items exist for org a1111111-1111-4111-8111-111111111111 (catalog block at top of this file).';
  end if;
end
$assert_bulk_bookings$;

insert into public.booking_status_history (
  id,
  organization_id,
  booking_id,
  from_status,
  to_status,
  reason
)
select
  pg_temp._seed_uuid(14, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  b.id,
  'draft'::public.booking_status,
  (array['quoted', 'confirmed', 'scheduled']::public.booking_status[])[1 + (g.i % 3)],
  'Status advance (bulk seed)'
from generate_series(1, 100) as g(i)
inner join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.price_quote_lines (
  id,
  organization_id,
  booking_id,
  pricing_unit,
  quantity,
  base_rate_inr,
  discount_bps,
  final_rate_inr,
  total_inr,
  group_agreement_label
)
select
  pg_temp._seed_uuid(15, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  b.id,
  b.pricing_unit,
  coalesce(b.estimated_quantity, 4),
  b.agreed_rate_inr,
  (g.i % 5) * 100,
  round(b.agreed_rate_inr * (1 - (g.i % 5) * 0.01), 2),
  round(coalesce(b.estimated_quantity, 4) * b.agreed_rate_inr * (1 - (g.i % 5) * 0.01), 2),
  case when g.i % 3 = 0 then 'Village group discount' else null end
from generate_series(1, 100) as g(i)
join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.booking_confirmations (
  id,
  organization_id,
  booking_id,
  locale,
  channel,
  message_text
)
select
  pg_temp._seed_uuid(16, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  b.id,
  'hi',
  'whatsapp_manual',
  'नमस्ते, आपकी बुकिंग AG-B' || lpad(g.i::text, 4, '0') || ' की पुष्टि हो गई है। — Dharti Agri'
from generate_series(1, 100) as g(i)
inner join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.booking_resources (
  id,
  organization_id,
  booking_id,
  asset_id,
  operator_id,
  role,
  allocated_range
)
select
  pg_temp._seed_uuid(17, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  b.id,
  a.id,
  op.id,
  'primary',
  tstzrange(b.scheduled_start, b.scheduled_end, '[)')
from generate_series(1, 100) as g(i)
join public.bookings b on b.id = pg_temp._seed_uuid(13, g.i)
inner join public.operators op
  on op.id = pg_temp._seed_uuid(1, 1 + ((g.i - 1) % 25))
  and op.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'harvester')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'harvester'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.communication_records (
  id,
  organization_id,
  enquiry_id,
  booking_id,
  channel,
  direction,
  body,
  locale
)
select
  pg_temp._seed_uuid(18, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  e.id,
  b.id,
  (array['phone', 'whatsapp', 'sms']::public.enquiry_channel[])[1 + (g.i % 3)],
  case when g.i % 2 = 0 then 'inbound' else 'outbound' end,
  'Call / message log for bulk row ' || g.i,
  'hi'
from generate_series(1, 100) as g(i)
inner join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
left join public.enquiries e
  on e.id = pg_temp._seed_uuid(12, g.i)
  and e.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.scheduling_conflicts (
  id,
  organization_id,
  booking_id,
  resource_type,
  resource_id,
  requested_range,
  reason
)
select
  pg_temp._seed_uuid(19, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  b.id,
  (array['machine', 'implement', 'operator'])[1 + (g.i % 3)],
  pg_temp._seed_uuid(1, 1 + ((g.i - 1) % 25)),
  tstzrange(
    timestamptz '2026-03-01 06:00:00+05:30' + (g.i * interval '5 hours'),
    timestamptz '2026-03-01 10:00:00+05:30' + (g.i * interval '5 hours'),
    '[)'
  ),
  'Detected overlap (synthetic audit) #' || g.i
from generate_series(1, 100) as g(i)
inner join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Work orders & field execution (100 each on core child tables)
-- ---------------------------------------------------------------------------

insert into public.work_orders (
  id,
  organization_id,
  work_order_no,
  booking_id,
  status,
  assigned_operator_id,
  started_at,
  completed_at
)
select
  pg_temp._seed_uuid(20, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'WO-B-' || lpad(g.i::text, 4, '0'),
  b.id,
  (array['assigned', 'in_progress', 'completed', 'completed', 'paused', 'cancelled']::public.work_order_status[])[1 + (g.i % 6)],
  op.id,
  timestamptz '2026-03-01 07:00:00+05:30' + (g.i * interval '5 hours'),
  case when g.i % 6 >= 2 then timestamptz '2026-03-01 11:00:00+05:30' + (g.i * interval '5 hours') else null end
from generate_series(1, 100) as g(i)
inner join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
left join lateral (
  select o.id
  from public.operators o
  where o.organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by o.created_at, o.id
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.operators oo
      where oo.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) op on true
on conflict (id) do update set
  status = excluded.status,
  assigned_operator_id = excluded.assigned_operator_id,
  started_at = excluded.started_at,
  completed_at = excluded.completed_at;

do $assert_bulk_work_orders$
begin
  if not exists (
    select 1
    from public.work_orders
    where id = pg_temp._seed_uuid(20, 1)
      and organization_id = 'a1111111-1111-4111-8111-111111111111'
  ) then
    raise exception
      'Bulk work_orders did not insert. Ensure bulk bookings exist (AG-B0001) and re-run this file from begin;.';
  end if;
end
$assert_bulk_work_orders$;

insert into public.work_order_events (
  id,
  organization_id,
  work_order_id,
  event_type,
  payload
)
select
  pg_temp._seed_uuid(21, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  (array['arrive', 'start', 'pause', 'resume', 'complete'])[1 + (g.i % 5)],
  jsonb_build_object('bulk', true, 'seq', g.i)
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.meter_readings (
  id,
  organization_id,
  work_order_id,
  asset_id,
  reading_type,
  engine_hours
)
select
  pg_temp._seed_uuid(22, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  a.id,
  case when g.i % 2 = 0 then 'start' else 'end' end,
  4000 + g.i * 3.5
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, 1 + ((g.i - 1) % 100))
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind = 'tractor'
  order by name
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.field_measurements (
  id,
  organization_id,
  work_order_id,
  area_acres,
  idle_minutes,
  farmer_claimed_acres,
  operator_measured_acres,
  is_disputed
)
select
  pg_temp._seed_uuid(23, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  round((4 + (g.i % 8) * 0.25)::numeric, 4),
  g.i % 45,
  round((4.1 + (g.i % 8) * 0.2)::numeric, 4),
  round((3.9 + (g.i % 8) * 0.2)::numeric, 4),
  g.i % 17 = 0
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.farmer_confirmations (
  id,
  organization_id,
  work_order_id,
  confirmed_by_customer_id,
  farmer_name,
  method
)
select
  pg_temp._seed_uuid(24, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  c.id,
  'Farmer confirm #' || g.i,
  (array['manual', 'otp', 'signature'])[1 + (g.i % 3)]
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.customers c
  on c.id = pg_temp._seed_uuid(10, g.i)
  and c.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.job_evidence (
  id,
  organization_id,
  work_order_id,
  storage_path,
  caption
)
select
  pg_temp._seed_uuid(25, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  'a1111111-1111-4111-8111-111111111111/work-orders/' || g.i || '/photo.jpg',
  'Field photo ' || g.i
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.fuel_transactions (
  id,
  organization_id,
  asset_id,
  work_order_id,
  liters,
  cost_inr,
  odometer_or_hours,
  notes
)
select
  pg_temp._seed_uuid(26, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  a.id,
  wo.id,
  round((18 + (g.i % 12))::numeric, 3),
  round((950 + g.i * 7)::numeric, 2),
  4000 + g.i * 2,
  'Bulk diesel fill #' || g.i
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'harvester')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'harvester'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.straw_reaper_followups (
  id,
  organization_id,
  source_work_order_id,
  field_id,
  customer_id,
  status,
  suggested_booking_id
)
select
  pg_temp._seed_uuid(27, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  wo.id,
  f.id,
  c.id,
  (array['suggested', 'booked', 'declined'])[1 + (g.i % 3)],
  case when g.i % 3 = 1 then b.id else null end
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.customers c
  on c.id = pg_temp._seed_uuid(10, g.i)
  and c.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.fields f
  on f.id = pg_temp._seed_uuid(11, g.i)
  and f.organization_id = 'a1111111-1111-4111-8111-111111111111'
left join public.bookings b
  on b.id = pg_temp._seed_uuid(13, g.i)
  and b.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Tool rentals & fleet maintenance (100 rows each)
-- ---------------------------------------------------------------------------

insert into public.tool_rentals (
  id,
  organization_id,
  asset_id,
  customer_id,
  status,
  daily_rate_inr,
  deposit_inr,
  checked_out_at,
  due_back_at,
  returned_at,
  late_fee_inr
)
select
  pg_temp._seed_uuid(28, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  t.id,
  c.id,
  (array['reserved', 'checked_out', 'returned', 'overdue', 'cancelled']::public.tool_rental_status[])[1 + (g.i % 5)],
  coalesce(t.daily_rate_inr, 300),
  coalesce(t.deposit_inr, 1000),
  timestamptz '2026-02-01 08:00:00+05:30' + (g.i * interval '2 days'),
  timestamptz '2026-02-04 08:00:00+05:30' + (g.i * interval '2 days'),
  case when g.i % 5 >= 2 then timestamptz '2026-02-03 18:00:00+05:30' + (g.i * interval '2 days') else null end,
  case when g.i % 5 = 3 then 150.00 else 0 end
from generate_series(1, 100) as g(i)
inner join public.customers c
  on c.id = pg_temp._seed_uuid(10, g.i)
  and c.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id, daily_rate_inr, deposit_inr
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind = 'tool'
  order by sku nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets ta
      where ta.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and ta.kind = 'tool')
  )
  limit 1
) t on true
on conflict (id) do nothing;

insert into public.tool_condition_records (
  id,
  organization_id,
  tool_rental_id,
  phase,
  condition_notes,
  damage_deduction_inr,
  condition_grade,
  damage_codes
)
select
  pg_temp._seed_uuid(29, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  tr.id,
  case when g.i % 2 = 0 then 'checkout' else 'return' end,
  'Condition check bulk #' || g.i,
  case when g.i % 11 = 0 then 250.00 else 0 end,
  (array['excellent', 'good', 'fair', 'damaged'])[1 + (g.i % 4)],
  case when g.i % 11 = 0 then array['nozzle_crack']::text[] else '{}'::text[] end
from generate_series(1, 100) as g(i)
inner join public.tool_rentals tr
  on tr.id = pg_temp._seed_uuid(28, g.i)
  and tr.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.deposits (
  id,
  organization_id,
  tool_rental_id,
  amount_inr,
  status
)
select
  pg_temp._seed_uuid(30, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  tr.id,
  1000.00,
  (array['held', 'partially_refunded', 'refunded', 'forfeited'])[1 + (g.i % 4)]
from generate_series(1, 100) as g(i)
inner join public.tool_rentals tr
  on tr.id = pg_temp._seed_uuid(28, g.i)
  and tr.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.deposit_deductions (
  id,
  organization_id,
  deposit_id,
  tool_rental_id,
  amount_inr,
  damage_codes,
  reason,
  status
)
select
  pg_temp._seed_uuid(31, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  d.id,
  tr.id,
  case when g.i % 9 = 0 then 200.00 else 0 end,
  case when g.i % 9 = 0 then array['housing_crack']::text[] else '{}'::text[] end,
  'Bulk deduction row ' || g.i,
  (array['pending_settlement', 'settled', 'waived'])[1 + (g.i % 3)]
from generate_series(1, 100) as g(i)
inner join public.deposits d
  on d.id = pg_temp._seed_uuid(30, g.i)
  and d.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.tool_rentals tr
  on tr.id = pg_temp._seed_uuid(28, g.i)
  and tr.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.maintenance_schedules (
  id,
  organization_id,
  asset_id,
  interval_engine_hours,
  last_service_engine_hours,
  task_name,
  is_active
)
select
  pg_temp._seed_uuid(32, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  a.id,
  case when a.kind = 'harvester' then 80 else 250 end,
  1000 + g.i * 10,
  'Scheduled service task #' || g.i,
  true
from generate_series(1, 100) as g(i)
inner join lateral (
  select id, kind
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'harvester', 'implement')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'harvester', 'implement'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

do $assert_bulk_schedules$
begin
  if (
    select count(*)
    from public.maintenance_schedules
    where id in (select pg_temp._seed_uuid(32, n) from generate_series(1, 100) as n)
  ) < 100 then
    raise exception
      'Bulk maintenance_schedules did not insert 100 rows. Need at least one tractor, harvester, or implement on this org.';
  end if;
end
$assert_bulk_schedules$;

insert into public.maintenance_records (
  id,
  organization_id,
  asset_id,
  performed_at,
  engine_hours_at_service,
  cost_inr,
  notes,
  schedule_id,
  status,
  spare_part_id,
  spare_part_qty
)
select
  pg_temp._seed_uuid(33, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  ms.asset_id,
  timestamptz '2026-01-15 09:00:00+05:30' + (g.i * interval '1 day'),
  1200 + g.i * 8,
  850 + g.i * 15,
  'Maintenance bulk #' || g.i,
  ms.id,
  'completed',
  sp.id,
  1 + (g.i % 3)
from generate_series(1, 100) as g(i)
inner join public.maintenance_schedules ms
  on ms.id = pg_temp._seed_uuid(32, g.i)
  and ms.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.spare_parts
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by sku
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.spare_parts spp
      where spp.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) sp on true
on conflict (id) do nothing;

insert into public.breakdown_incidents (
  id,
  organization_id,
  asset_id,
  work_order_id,
  description,
  severity,
  status,
  reported_by_role,
  mechanic_notified_at
)
select
  pg_temp._seed_uuid(34, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  a.id,
  wo.id,
  'Synthetic breakdown report #' || g.i,
  (array['low', 'medium', 'high', 'critical'])[1 + (g.i % 4)],
  (array['open', 'in_repair', 'resolved'])[1 + (g.i % 3)],
  'operator',
  timestamptz '2026-02-10 14:00:00+05:30' + (g.i * interval '3 hours')
from generate_series(1, 100) as g(i)
left join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, 1 + ((g.i - 1) % 100))
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'harvester')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'harvester'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.inventory_movements (
  id,
  organization_id,
  spare_part_id,
  quantity_delta,
  reason,
  breakdown_incident_id
)
select
  pg_temp._seed_uuid(35, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  sp.id,
  case when g.i % 4 = 0 then 10 else -1 end,
  case when g.i % 4 = 0 then 'restock' else 'consumed_on_job' end,
  bi.id
from generate_series(1, 100) as g(i)
inner join public.breakdown_incidents bi
  on bi.id = pg_temp._seed_uuid(34, g.i)
  and bi.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.spare_parts
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by sku
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.spare_parts spp
      where spp.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) sp on true
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Finance (100 invoices, lines, payments, allocations, time entries)
-- ---------------------------------------------------------------------------

insert into public.rate_cards (
  id,
  organization_id,
  service_catalog_item_id,
  sku,
  label,
  unit,
  rate_inr,
  effective_from,
  is_active
)
select
  pg_temp._seed_uuid(36, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  svc.id,
  'RC-BULK-' || lpad(g.i::text, 3, '0'),
  'Rate card bulk #' || g.i,
  svc.default_unit,
  svc.default_rate_inr - (g.i % 5) * 25,
  date '2026-01-01' + ((g.i % 12) * interval '1 month'),
  g.i % 7 <> 0
from generate_series(1, 100) as g(i)
cross join lateral (
  select id, default_unit, default_rate_inr
  from public.service_catalog_items
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by code
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.service_catalog_items sci
      where sci.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) svc
on conflict (id) do nothing;

insert into public.invoices (
  id,
  organization_id,
  invoice_no,
  customer_id,
  status,
  issue_date,
  due_date,
  subtotal_inr,
  tax_inr,
  total_inr,
  season,
  paid_inr,
  issued_at
)
select
  pg_temp._seed_uuid(37, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'INV-B-' || lpad(g.i::text, 4, '0'),
  pg_temp._seed_uuid(10, g.i),
  (array['draft', 'issued', 'partially_paid', 'paid', 'paid', 'void']::public.invoice_status[])[1 + (g.i % 6)],
  date '2026-03-01' + ((g.i % 25) * interval '1 day'),
  date '2026-03-10' + ((g.i % 25) * interval '1 day'),
  amt.sub,
  0,
  amt.sub,
  case when g.i % 2 = 0 then 'Kharif 2026' else 'Rabi 2026' end,
  case when g.i % 6 >= 3 then amt.sub else amt.sub * 0.5 end,
  timestamptz '2026-03-01 12:00:00+05:30' + (g.i * interval '1 hour')
from generate_series(1, 100) as g(i)
cross join lateral (
  select round((3500 + g.i * 47)::numeric, 2) as sub
) amt
on conflict (id) do nothing;

insert into public.invoice_items (
  id,
  organization_id,
  invoice_id,
  description,
  quantity,
  unit,
  unit_price_inr,
  line_total_inr,
  work_order_id,
  tax_rate_pct,
  tax_amount_inr,
  hsn_sac
)
select
  pg_temp._seed_uuid(38, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  inv.id,
  'Field service charge (bulk #' || g.i || ')',
  round((4 + (g.i % 6) * 0.5)::numeric, 4),
  'acre'::public.pricing_unit,
  900,
  round((4 + (g.i % 6) * 0.5) * 900, 2),
  wo.id,
  0,
  0,
  '998599'
from generate_series(1, 100) as g(i)
inner join public.invoices inv
  on inv.id = pg_temp._seed_uuid(37, g.i)
  and inv.organization_id = 'a1111111-1111-4111-8111-111111111111'
left join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.payments (
  id,
  organization_id,
  customer_id,
  invoice_id,
  amount_inr,
  method,
  reference_no,
  notes
)
select
  pg_temp._seed_uuid(39, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  c.id,
  inv.id,
  greatest(500, round((3000 + g.i * 41)::numeric, 2)),
  (array['cash', 'upi', 'bank_transfer', 'other']::public.payment_method[])[1 + (g.i % 4)],
  'UPI-BULK-' || lpad(g.i::text, 5, '0'),
  'Payment bulk #' || g.i
from generate_series(1, 100) as g(i)
inner join public.customers c
  on c.id = pg_temp._seed_uuid(10, g.i)
  and c.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.invoices inv
  on inv.id = pg_temp._seed_uuid(37, g.i)
  and inv.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.payment_allocations (
  id,
  organization_id,
  payment_id,
  invoice_id,
  amount_inr
)
select
  pg_temp._seed_uuid(40, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  pg_temp._seed_uuid(39, g.i),
  pg_temp._seed_uuid(37, g.i),
  p.amount_inr
from generate_series(1, 100) as g(i)
join public.payments p on p.id = pg_temp._seed_uuid(39, g.i)
on conflict (id) do nothing;

insert into public.deferred_payment_promises (
  id,
  organization_id,
  customer_id,
  invoice_id,
  promised_amount_inr,
  promise_date,
  crop_note,
  status
)
select
  pg_temp._seed_uuid(41, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  c.id,
  inv.id,
  greatest(1000, round((2000 + g.i * 33)::numeric, 2)),
  date '2026-11-15' + ((g.i % 20) * interval '1 day'),
  'Post-harvest soybean settlement #' || g.i,
  (array['open', 'kept', 'overdue', 'defaulted'])[1 + (g.i % 4)]
from generate_series(1, 100) as g(i)
inner join public.customers c
  on c.id = pg_temp._seed_uuid(10, g.i)
  and c.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join public.invoices inv
  on inv.id = pg_temp._seed_uuid(37, g.i)
  and inv.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.operator_time_entries (
  id,
  organization_id,
  operator_id,
  work_order_id,
  hours,
  rate_inr,
  total_inr,
  status,
  worked_on
)
select
  pg_temp._seed_uuid(42, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  op.id,
  wo.id,
  round((5 + (g.i % 4))::numeric, 2),
  180,
  round((5 + (g.i % 4)) * 180, 2),
  (array['pending', 'approved', 'paid'])[1 + (g.i % 3)],
  date '2026-03-01' + ((g.i % 28) * interval '1 day')
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select o.id
  from public.operators o
  where o.organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by o.created_at, o.id
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.operators oo
      where oo.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) op on true
on conflict (id) do nothing;

insert into public.operator_payouts (
  id,
  organization_id,
  operator_id,
  batch_ref,
  amount_inr,
  method
)
select
  pg_temp._seed_uuid(43, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  op.id,
  'PAYOUT-B-' || lpad(g.i::text, 4, '0'),
  round((900 + g.i * 55)::numeric, 2),
  'upi'::public.payment_method
from generate_series(1, 100) as g(i)
inner join public.operators op
  on op.id = pg_temp._seed_uuid(1, 1 + ((g.i - 1) % 25))
  and op.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.operator_compensation (
  id,
  organization_id,
  operator_id,
  work_order_id,
  hours,
  rate_inr,
  total_inr
)
select
  pg_temp._seed_uuid(44, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  op.id,
  wo.id,
  6,
  180,
  1080
from generate_series(1, 100) as g(i)
inner join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, g.i)
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select o.id
  from public.operators o
  where o.organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by o.created_at, o.id
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.operators oo
      where oo.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) op on true
on conflict (id) do nothing;

insert into public.equipment_loans (
  id,
  organization_id,
  asset_id,
  lender,
  principal_inr,
  emi_inr,
  next_due_date
)
select
  pg_temp._seed_uuid(45, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  a.id,
  (array['HDFC Tractor Finance', 'Mahindra Finance', 'SBI Agri', 'Bajaj Finserv'])[1 + (g.i % 4)],
  850000 + g.i * 12000,
  18500 + (g.i % 6) * 500,
  date '2026-04-05' + ((g.i % 12) * interval '1 month')
from generate_series(1, 100) as g(i)
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'harvester')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'harvester'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.loan_installments (
  id,
  organization_id,
  equipment_loan_id,
  installment_no,
  due_date,
  amount_inr,
  status,
  paid_at
)
select
  pg_temp._seed_uuid(46, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  el.id,
  1 + (g.i % 12),
  date '2026-01-05' + ((g.i % 12) * interval '1 month'),
  round((18000 + g.i * 50)::numeric, 2),
  (array['due', 'paid', 'overdue'])[1 + (g.i % 3)],
  case when g.i % 3 = 1 then timestamptz '2026-01-04 10:00:00+05:30' + (g.i * interval '1 day') else null end
from generate_series(1, 100) as g(i)
inner join public.equipment_loans el
  on el.id = pg_temp._seed_uuid(45, g.i)
  and el.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;

insert into public.subsidy_claims (
  id,
  organization_id,
  asset_id,
  scheme_name,
  claim_percent,
  amount_inr,
  status
)
select
  pg_temp._seed_uuid(47, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  a.id,
  'SMAM / State subsidy bulk #' || g.i,
  25 + (g.i % 15),
  45000 + g.i * 800,
  (array['pending', 'approved', 'rejected', 'paid'])[1 + (g.i % 4)]
from generate_series(1, 100) as g(i)
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
    and kind in ('tractor', 'implement')
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111'
        and aa.kind in ('tractor', 'implement'))
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.operational_expenses (
  id,
  organization_id,
  category,
  amount_inr,
  asset_id,
  work_order_id,
  notes
)
select
  pg_temp._seed_uuid(48, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  (array['yard_rent', 'staff_meal', 'toll', 'repair_misc', 'office'])[1 + (g.i % 5)],
  250 + g.i * 19,
  a.id,
  wo.id,
  'Opex bulk #' || g.i
from generate_series(1, 100) as g(i)
left join public.work_orders wo
  on wo.id = pg_temp._seed_uuid(20, 1 + ((g.i - 1) % 100))
  and wo.organization_id = 'a1111111-1111-4111-8111-111111111111'
inner join lateral (
  select id
  from public.assets
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by registration_no nulls last, name
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.assets aa
      where aa.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) a on true
on conflict (id) do nothing;

insert into public.pricing_agreements (
  id,
  organization_id,
  service_catalog_item_id,
  farmer_group_id,
  customer_id,
  unit,
  rate_inr,
  valid_from,
  valid_to
)
select
  pg_temp._seed_uuid(49, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  svc.id,
  case when g.i % 2 = 0 then pg_temp._seed_uuid(201, ((g.i - 1) % 10) + 1) else null end,
  case when g.i % 2 = 1 then pg_temp._seed_uuid(10, g.i) else null end,
  svc.default_unit,
  svc.default_rate_inr * 0.95,
  date '2026-01-01',
  date '2026-12-31'
from generate_series(1, 100) as g(i)
cross join lateral (
  select id, default_unit, default_rate_inr
  from public.service_catalog_items
  where organization_id = 'a1111111-1111-4111-8111-111111111111'
  order by code
  offset (g.i - 1) % greatest(
    1,
    (select count(*)::integer from public.service_catalog_items sci
      where sci.organization_id = 'a1111111-1111-4111-8111-111111111111')
  )
  limit 1
) svc
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Notifications, audit, partners
-- ---------------------------------------------------------------------------

insert into public.notifications (
  id,
  organization_id,
  channel,
  title,
  body
)
select
  pg_temp._seed_uuid(50, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'in_app',
  'Bulk notification #' || g.i,
  'Synthetic alert for booking AG-B' || lpad((1 + (g.i % 100))::text, 4, '0')
from generate_series(1, 100) as g(i)
on conflict (id) do nothing;

insert into public.audit_events (
  id,
  organization_id,
  entity_table,
  entity_id,
  action,
  diff
)
select
  pg_temp._seed_uuid(51, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  (array['bookings', 'work_orders', 'invoices', 'assets'])[1 + (g.i % 4)],
  pg_temp._seed_uuid(13, 1 + (g.i % 100)),
  (array['insert', 'update', 'status_change']::public.audit_action[])[1 + (g.i % 3)],
  jsonb_build_object('bulk', true, 'seq', g.i)
from generate_series(1, 100) as g(i)
on conflict (id) do nothing;

insert into public.external_capacity_providers (
  id,
  organization_id,
  name,
  contact_phone,
  is_active
)
select
  pg_temp._seed_uuid(52, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  'Partner contractor #' || g.i,
  '98930' || lpad(g.i::text, 5, '0'),
  g.i % 8 <> 0
from generate_series(1, 100) as g(i)
on conflict (id) do nothing;

insert into public.refunds (
  id,
  organization_id,
  deposit_id,
  amount_inr
)
select
  pg_temp._seed_uuid(53, g.i),
  'a1111111-1111-4111-8111-111111111111'::uuid,
  d.id,
  case when g.i % 4 >= 2 then 500.00 else 1000.00 end
from generate_series(1, 100) as g(i)
inner join public.deposits d
  on d.id = pg_temp._seed_uuid(30, g.i)
  and d.organization_id = 'a1111111-1111-4111-8111-111111111111'
on conflict (id) do nothing;
    
commit;

-- Quick counts (optional):
-- select 'customers', count(*) from customers where id >= 'f2000001-0000-4000-8000-000000000001'::uuid
-- union all select 'bookings', count(*) from bookings where booking_no like 'AG-B%';