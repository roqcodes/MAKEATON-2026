-- Phase 04: Fleet & Assets extensions
-- Builds on 20251219120000_agrigrid_core.sql without breaking existing tables.

-- ---------------------------------------------------------------------------
-- 1. Extend assets table for machinery, implements, and small tools
-- ---------------------------------------------------------------------------

alter table public.assets
  add column if not exists category text,
  add column if not exists sku text,
  add column if not exists qty_total integer not null default 1 check (qty_total >= 0),
  add column if not exists qty_available integer not null default 1 check (qty_available >= 0),
  add column if not exists daily_rate_inr numeric(14, 2),
  add column if not exists make_model text,
  add column if not exists year_of_purchase integer;

alter table public.assets
  drop constraint if exists assets_qty_available_lte_total;
alter table public.assets
  add constraint assets_qty_available_lte_total check (qty_available <= qty_total);

create unique index if not exists idx_assets_org_sku
  on public.assets (organization_id, sku)
  where sku is not null;

-- ---------------------------------------------------------------------------
-- 2. Extend tool_condition_records with structured damage codes
-- ---------------------------------------------------------------------------

alter table public.tool_condition_records
  add column if not exists condition_grade text not null default 'good'
    check (condition_grade in ('excellent', 'good', 'fair', 'damaged', 'unusable')),
  add column if not exists damage_codes text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- 3. Extend maintenance schedules & records for engine-hour tracking
-- ---------------------------------------------------------------------------

alter table public.maintenance_schedules
  add column if not exists last_service_engine_hours numeric(12, 2) not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

alter table public.maintenance_records
  add column if not exists schedule_id uuid references public.maintenance_schedules (id) on delete set null,
  add column if not exists work_order_ref text,
  add column if not exists status text not null default 'completed'
    check (status in ('due', 'in_progress', 'completed', 'cancelled')),
  add column if not exists spare_part_id uuid references public.spare_parts (id) on delete set null,
  add column if not exists spare_part_qty numeric(12, 2);

-- ---------------------------------------------------------------------------
-- 4. Extend breakdown_incidents with severity & resolution tracking
-- ---------------------------------------------------------------------------

alter table public.breakdown_incidents
  add column if not exists severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  add column if not exists status text not null default 'open'
    check (status in ('open', 'in_repair', 'resolved')),
  add column if not exists reported_by_role text not null default 'operator',
  add column if not exists resolution_notes text;

-- ---------------------------------------------------------------------------
-- 5. Deposit deductions header (finance completes settlement in Phase 05)
-- ---------------------------------------------------------------------------

create table if not exists public.deposit_deductions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  deposit_id uuid not null references public.deposits (id) on delete cascade,
  tool_rental_id uuid not null references public.tool_rentals (id) on delete cascade,
  amount_inr numeric(14, 2) not null check (amount_inr >= 0),
  damage_codes text[] not null default '{}',
  reason text,
  status text not null default 'pending_settlement'
    check (status in ('pending_settlement', 'settled', 'waived')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Convenience domain views aligned with Phase 04 terminology
-- ---------------------------------------------------------------------------

create or replace view public.machines as
select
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
  year_of_purchase,
  created_at,
  updated_at
from public.assets
where kind in ('tractor', 'harvester');

create or replace view public.implements as
select
  id,
  organization_id,
  category,
  name,
  registration_no,
  status,
  make_model,
  year_of_purchase,
  created_at,
  updated_at
from public.assets
where kind = 'implement';

create or replace view public.machine_implement_compatibility as
select
  id,
  organization_id,
  tractor_asset_id as machine_id,
  implement_asset_id as implement_id
from public.asset_compatibility;

create or replace view public.tools as
select
  id,
  organization_id,
  sku,
  category,
  name,
  status,
  qty_total,
  qty_available,
  daily_rate_inr,
  deposit_inr,
  created_at,
  updated_at
from public.assets
where kind = 'tool';

create or replace view public.tool_condition_reports as
select * from public.tool_condition_records;

create or replace view public.maintenance_work_orders as
select * from public.maintenance_records;

-- ---------------------------------------------------------------------------
-- 7. Indexes for fleet operational queries
-- ---------------------------------------------------------------------------

create index if not exists idx_assets_org_kind_status
  on public.assets (organization_id, kind, status);
create index if not exists idx_tool_rentals_org_status_due
  on public.tool_rentals (organization_id, status, due_back_at);
create index if not exists idx_breakdown_incidents_org_status
  on public.breakdown_incidents (organization_id, status, reported_at desc);
create index if not exists idx_maintenance_schedules_asset
  on public.maintenance_schedules (organization_id, asset_id)
  where is_active;
create index if not exists idx_inventory_movements_part
  on public.inventory_movements (organization_id, spare_part_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 8. Row-Level Security for Phase 04 tables
-- ---------------------------------------------------------------------------

alter table public.asset_compatibility enable row level security;
alter table public.tool_rentals enable row level security;
alter table public.tool_condition_records enable row level security;
alter table public.maintenance_schedules enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.breakdown_incidents enable row level security;
alter table public.spare_parts enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.deposits enable row level security;
alter table public.deposit_deductions enable row level security;
alter table public.notifications enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'asset_compatibility',
    'tool_condition_records',
    'maintenance_schedules',
    'maintenance_records',
    'breakdown_incidents',
    'spare_parts',
    'inventory_movements',
    'deposits',
    'deposit_deductions',
    'notifications'
  ]
  loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = format('org_scope_%s', t)
    ) then
      execute format(
        'create policy org_scope_%I on public.%I for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))',
        t, t
      );
    end if;
  end loop;
end $$;
