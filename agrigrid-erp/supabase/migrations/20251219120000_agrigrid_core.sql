-- AgriGrid core schema — Phase 00 foundation
-- Canonical land: acres (numeric 12,4). Money: numeric(14,2) INR.

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";
create extension if not exists "postgis";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.org_role as enum (
  'owner',
  'manager',
  'dispatcher',
  'mechanic',
  'operator',
  'accounts',
  'viewer'
);

create type public.customer_kind as enum ('farmer', 'commercial');

create type public.enquiry_channel as enum (
  'phone',
  'missed_call',
  'whatsapp',
  'sms',
  'walk_in',
  'mobile_app',
  'agent'
);

create type public.enquiry_status as enum (
  'open',
  'qualified',
  'converted',
  'lost',
  'spam'
);

create type public.booking_status as enum (
  'draft',
  'quoted',
  'confirmed',
  'queued',
  'scheduled',
  'in_service',
  'completed',
  'cancelled',
  'no_show'
);

create type public.pricing_unit as enum ('hour', 'acre', 'day', 'fixed');

create type public.asset_kind as enum ('tractor', 'implement', 'harvester', 'tool', 'other');

create type public.asset_status as enum (
  'available',
  'allocated',
  'in_service',
  'maintenance',
  'breakdown',
  'retired'
);

create type public.work_order_status as enum (
  'draft',
  'assigned',
  'in_progress',
  'paused',
  'completed',
  'cancelled',
  'disputed'
);

create type public.tool_rental_status as enum (
  'reserved',
  'checked_out',
  'returned',
  'overdue',
  'lost',
  'cancelled'
);

create type public.invoice_status as enum (
  'draft',
  'issued',
  'partially_paid',
  'paid',
  'void',
  'written_off'
);

create type public.payment_method as enum ('cash', 'upi', 'bank_transfer', 'adjustment', 'other');

create type public.audit_action as enum ('insert', 'update', 'delete', 'status_change');

-- ---------------------------------------------------------------------------
-- Organizations & membership
-- ---------------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  timezone text not null default 'Asia/Kolkata',
  currency_code char(3) not null default 'INR',
  locale text not null default 'en-IN',
  bigha_district_label text,
  bigha_to_acre_factor numeric(10, 6),
  gst_farm_hire_zero_rated boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  preferred_language text default 'hi',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.org_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Geography & customers
-- ---------------------------------------------------------------------------

create table public.villages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  district text,
  travel_minutes_from_yard integer,
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.farmer_groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  village_id uuid references public.villages (id),
  leader_name text,
  agreed_discount_bps integer default 0,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind public.customer_kind not null default 'farmer',
  display_name text not null,
  phone text,
  whatsapp_phone text,
  village_id uuid references public.villages (id),
  farmer_group_id uuid references public.farmer_groups (id),
  language_preference text default 'hi',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  village_id uuid references public.villages (id),
  label text,
  area_acres numeric(12, 4) not null check (area_acres > 0),
  entered_unit text,
  entered_value numeric(12, 4),
  bigha_factor_used numeric(10, 6),
  crop_season text,
  geometry geography(point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Demand intake
-- ---------------------------------------------------------------------------

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  channel public.enquiry_channel not null,
  status public.enquiry_status not null default 'open',
  customer_id uuid references public.customers (id),
  phone text,
  village_id uuid references public.villages (id),
  requested_service text,
  preferred_date date,
  notes text,
  missed_call_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.communication_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  enquiry_id uuid references public.enquiries (id) on delete set null,
  booking_id uuid,
  channel public.enquiry_channel not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  body text,
  locale text default 'hi',
  delivery_status text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catalogue & pricing
-- ---------------------------------------------------------------------------

create table public.service_catalog_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  default_unit public.pricing_unit not null,
  default_rate_inr numeric(14, 2) not null,
  requires_operator boolean not null default true,
  requires_tractor boolean not null default false,
  is_active boolean not null default true,
  unique (organization_id, code)
);

create table public.pricing_agreements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  service_catalog_item_id uuid not null references public.service_catalog_items (id) on delete cascade,
  farmer_group_id uuid references public.farmer_groups (id),
  customer_id uuid references public.customers (id),
  unit public.pricing_unit not null,
  rate_inr numeric(14, 2) not null,
  valid_from date,
  valid_to date,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Fleet
-- ---------------------------------------------------------------------------

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind public.asset_kind not null,
  name text not null,
  registration_no text,
  status public.asset_status not null default 'available',
  engine_hours numeric(12, 2) not null default 0,
  last_service_engine_hours numeric(12, 2),
  service_interval_hours numeric(12, 2),
  deposit_inr numeric(14, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.asset_compatibility (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tractor_asset_id uuid not null references public.assets (id) on delete cascade,
  implement_asset_id uuid not null references public.assets (id) on delete cascade,
  unique (tractor_asset_id, implement_asset_id)
);

create table public.operators (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid references public.profiles (id),
  display_name text not null,
  phone text,
  hourly_rate_inr numeric(14, 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.operator_availability (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  operator_id uuid not null references public.operators (id) on delete cascade,
  unavailable_range tstzrange not null,
  reason text,
  exclude using gist (operator_id with =, unavailable_range with &&)
);

-- ---------------------------------------------------------------------------
-- Bookings & scheduling
-- ---------------------------------------------------------------------------

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_no text not null,
  customer_id uuid not null references public.customers (id),
  field_id uuid references public.fields (id),
  village_id uuid references public.villages (id),
  service_catalog_item_id uuid not null references public.service_catalog_items (id),
  status public.booking_status not null default 'draft',
  pricing_unit public.pricing_unit not null,
  agreed_rate_inr numeric(14, 2) not null,
  estimated_quantity numeric(12, 4),
  queue_position integer,
  queue_entered_at timestamptz,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  travel_buffer_minutes integer default 0,
  hindi_confirmation_sent_at timestamptz,
  enquiry_id uuid references public.enquiries (id),
  notes text,
  version integer not null default 1,
  client_idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, booking_no),
  unique (organization_id, client_idempotency_key)
);

alter table public.communication_records
  add constraint communication_records_booking_fk
  foreign key (booking_id) references public.bookings (id) on delete set null;

create table public.booking_resources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  asset_id uuid references public.assets (id),
  operator_id uuid references public.operators (id),
  role text not null default 'primary',
  allocated_range tstzrange,
  exclude using gist (
    asset_id with =,
    allocated_range with &&
  ) where (asset_id is not null and allocated_range is not null)
);

-- ---------------------------------------------------------------------------
-- Work orders & field execution
-- ---------------------------------------------------------------------------

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_no text not null,
  booking_id uuid not null references public.bookings (id),
  status public.work_order_status not null default 'draft',
  assigned_operator_id uuid references public.operators (id),
  started_at timestamptz,
  completed_at timestamptz,
  disputed_reason text,
  mobile_sync_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, work_order_no)
);

create table public.work_order_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  recorded_by uuid references auth.users (id),
  recorded_at timestamptz not null default now()
);

create table public.meter_readings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  reading_type text not null check (reading_type in ('start', 'end')),
  engine_hours numeric(12, 2) not null,
  photo_url text,
  captured_at timestamptz not null default now(),
  captured_by uuid references auth.users (id)
);

create table public.field_measurements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  area_acres numeric(12, 4) not null,
  idle_minutes integer default 0,
  farmer_claimed_acres numeric(12, 4),
  operator_measured_acres numeric(12, 4),
  is_disputed boolean not null default false,
  evidence_url text,
  created_at timestamptz not null default now()
);

create table public.farmer_confirmations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  confirmed_by_customer_id uuid references public.customers (id),
  signature_capture jsonb,
  confirmed_at timestamptz not null default now()
);

create table public.fuel_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  work_order_id uuid references public.work_orders (id),
  liters numeric(12, 3) not null,
  cost_inr numeric(14, 2),
  odometer_or_hours numeric(12, 2),
  filled_at timestamptz not null default now(),
  notes text
);

-- ---------------------------------------------------------------------------
-- Tool rentals
-- ---------------------------------------------------------------------------

create table public.tool_rentals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  customer_id uuid not null references public.customers (id),
  status public.tool_rental_status not null default 'reserved',
  daily_rate_inr numeric(14, 2) not null,
  deposit_inr numeric(14, 2) not null default 1000,
  checked_out_at timestamptz,
  due_back_at timestamptz,
  returned_at timestamptz,
  late_fee_inr numeric(14, 2) default 0,
  created_at timestamptz not null default now()
);

create table public.tool_condition_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tool_rental_id uuid not null references public.tool_rentals (id) on delete cascade,
  phase text not null check (phase in ('checkout', 'return')),
  condition_notes text,
  damage_deduction_inr numeric(14, 2) default 0,
  photo_url text,
  recorded_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Maintenance & inventory
-- ---------------------------------------------------------------------------

create table public.maintenance_schedules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id) on delete cascade,
  interval_engine_hours numeric(12, 2) not null,
  task_name text not null
);

create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  performed_at timestamptz not null default now(),
  engine_hours_at_service numeric(12, 2) not null,
  cost_inr numeric(14, 2),
  notes text
);

create table public.breakdown_incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  work_order_id uuid references public.work_orders (id),
  reported_at timestamptz not null default now(),
  resolved_at timestamptz,
  description text not null,
  mechanic_notified_at timestamptz
);

create table public.spare_parts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  sku text not null,
  name text not null,
  quantity_on_hand numeric(12, 2) not null default 0,
  reorder_level numeric(12, 2) default 0,
  unique (organization_id, sku)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  spare_part_id uuid not null references public.spare_parts (id),
  quantity_delta numeric(12, 2) not null,
  reason text,
  breakdown_incident_id uuid references public.breakdown_incidents (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Finance
-- ---------------------------------------------------------------------------

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  invoice_no text not null,
  customer_id uuid not null references public.customers (id),
  status public.invoice_status not null default 'draft',
  issue_date date not null default current_date,
  due_date date,
  subtotal_inr numeric(14, 2) not null default 0,
  tax_inr numeric(14, 2) not null default 0,
  total_inr numeric(14, 2) not null default 0,
  gst_zero_rated boolean not null default true,
  consolidated_statement_id uuid,
  created_at timestamptz not null default now(),
  unique (organization_id, invoice_no)
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  description text not null,
  quantity numeric(12, 4) not null,
  unit public.pricing_unit not null,
  unit_price_inr numeric(14, 2) not null,
  line_total_inr numeric(14, 2) not null,
  work_order_id uuid references public.work_orders (id),
  tool_rental_id uuid references public.tool_rentals (id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id),
  invoice_id uuid references public.invoices (id),
  amount_inr numeric(14, 2) not null check (amount_inr > 0),
  method public.payment_method not null,
  reference_no text,
  received_at timestamptz not null default now(),
  notes text
);

create table public.deposits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tool_rental_id uuid not null references public.tool_rentals (id),
  amount_inr numeric(14, 2) not null,
  status text not null default 'held' check (status in ('held', 'partially_refunded', 'refunded', 'forfeited')),
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  deposit_id uuid not null references public.deposits (id),
  amount_inr numeric(14, 2) not null,
  refunded_at timestamptz not null default now()
);

create table public.operator_compensation (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  operator_id uuid not null references public.operators (id),
  work_order_id uuid references public.work_orders (id),
  hours numeric(8, 2) not null,
  rate_inr numeric(14, 2) not null,
  total_inr numeric(14, 2) not null,
  pay_period daterange,
  created_at timestamptz not null default now()
);

create table public.equipment_loans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  lender text not null,
  principal_inr numeric(14, 2) not null,
  emi_inr numeric(14, 2) not null,
  next_due_date date
);

create table public.subsidy_claims (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  asset_id uuid not null references public.assets (id),
  scheme_name text not null,
  claim_percent numeric(5, 2),
  amount_inr numeric(14, 2),
  status text not null default 'pending'
);

create table public.operational_expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  category text not null,
  amount_inr numeric(14, 2) not null,
  asset_id uuid references public.assets (id),
  work_order_id uuid references public.work_orders (id),
  incurred_at timestamptz not null default now(),
  notes text
);

-- ---------------------------------------------------------------------------
-- Intelligence prep & partners
-- ---------------------------------------------------------------------------

create table public.external_capacity_providers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  contact_phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  entity_table text not null,
  entity_id uuid not null,
  action public.audit_action not null,
  actor_id uuid references auth.users (id),
  diff jsonb,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id),
  channel text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index idx_customers_org_village on public.customers (organization_id, village_id);
create index idx_bookings_org_status on public.bookings (organization_id, status);
create index idx_bookings_queue on public.bookings (organization_id, queue_position) where status = 'queued';
create index idx_work_orders_booking on public.work_orders (booking_id);
create index idx_invoices_customer on public.invoices (organization_id, customer_id, status);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_organizations_updated before update on public.organizations
for each row execute function public.set_updated_at();
create trigger trg_customers_updated before update on public.customers
for each row execute function public.set_updated_at();
create trigger trg_bookings_updated before update on public.bookings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.villages enable row level security;
alter table public.farmer_groups enable row level security;
alter table public.customers enable row level security;
alter table public.fields enable row level security;
alter table public.enquiries enable row level security;
alter table public.bookings enable row level security;
alter table public.assets enable row level security;
alter table public.work_orders enable row level security;
alter table public.invoices enable row level security;

create or replace function public.user_org_ids()
returns setof uuid
language sql
stable
security invoker
set search_path = public
as $$
  select organization_id from public.organization_members
  where user_id = (select auth.uid()) and is_active;
$$;

create policy org_select on public.organizations for select to authenticated
using (id in (select public.user_org_ids()));

create policy org_member_tables on public.customers for all to authenticated
using (organization_id in (select public.user_org_ids()))
with check (organization_id in (select public.user_org_ids()));

-- Reuse pattern: org-scoped tables (apply same policy name per table in app migrations if needed)
do $$
declare
  t text;
begin
  foreach t in array array[
    'villages','farmer_groups','fields','enquiries','bookings','assets',
    'operators','work_orders','invoices','tool_rentals','fuel_transactions'
  ]
  loop
    execute format(
      'create policy org_scope_%I on public.%I for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))',
      t, t
    );
  end loop;
end $$;

create policy profiles_self on public.profiles for select to authenticated
using (id = (select auth.uid()));
create policy profiles_self_update on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy members_read on public.organization_members for select to authenticated
using (organization_id in (select public.user_org_ids()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;