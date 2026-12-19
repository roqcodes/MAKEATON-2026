-- Farmer mobile: crop seasons, packages, booking extras, RPCs, RLS.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.crop_season_status as enum ('active', 'completed', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.crop_stage_status as enum ('upcoming', 'current', 'booked', 'completed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.booking_source as enum ('mobile', 'assistant', 'package', 'erp');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Bookings & fields extras
-- ---------------------------------------------------------------------------

alter table public.bookings
  add column if not exists preferred_date date,
  add column if not exists preferred_time_window text,
  add column if not exists gate_note text,
  add column if not exists source public.booking_source default 'erp';

alter table public.fields
  add column if not exists soil_note text,
  add column if not exists access_note text;

alter table public.invoices
  add column if not exists booking_id uuid references public.bookings (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Crop seasons
-- ---------------------------------------------------------------------------

create table if not exists public.crop_seasons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  field_id uuid not null references public.fields (id) on delete cascade,
  title text not null,
  crop text not null,
  season_label text not null,
  status public.crop_season_status not null default 'active',
  start_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crop_season_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  season_id uuid not null references public.crop_seasons (id) on delete cascade,
  position integer not null,
  title text not null,
  subtitle text,
  status public.crop_stage_status not null default 'upcoming',
  service_catalog_item_id uuid references public.service_catalog_items (id),
  target_date date,
  booking_id uuid references public.bookings (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (season_id, position)
);

create index if not exists idx_crop_seasons_customer on public.crop_seasons (customer_id);
create index if not exists idx_crop_season_stages_season on public.crop_season_stages (season_id);

-- ---------------------------------------------------------------------------
-- Service packages (yard-managed, farmer read)
-- ---------------------------------------------------------------------------

create table if not exists public.service_packages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  code text not null,
  title text not null,
  crop text not null,
  description text,
  list_total_inr numeric(14, 2) not null default 0,
  bundle_total_inr numeric(14, 2) not null default 0,
  group_discount_inr numeric(14, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table if not exists public.service_package_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  package_id uuid not null references public.service_packages (id) on delete cascade,
  position integer not null,
  title text not null,
  period_label text,
  amount_inr numeric(14, 2) not null default 0,
  service_catalog_item_id uuid references public.service_catalog_items (id),
  unique (package_id, position)
);

create table if not exists public.package_enrollments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  package_id uuid not null references public.service_packages (id),
  season_id uuid references public.crop_seasons (id) on delete set null,
  village_group_opt_in boolean not null default false,
  estimated_total_inr numeric(14, 2),
  status text not null default 'requested',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.crop_seasons enable row level security;
alter table public.crop_season_stages enable row level security;
alter table public.service_packages enable row level security;
alter table public.service_package_items enable row level security;
alter table public.package_enrollments enable row level security;

drop policy if exists farmer_crop_seasons_all on public.crop_seasons;
create policy farmer_crop_seasons_all on public.crop_seasons
  for all to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()))
  with check (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_crop_season_stages_all on public.crop_season_stages;
create policy farmer_crop_season_stages_all on public.crop_season_stages
  for all to authenticated
  using (
    season_id in (
      select id from public.crop_seasons
      where customer_id in (select public.current_farmer_customer_ids())
    )
  )
  with check (
    season_id in (
      select id from public.crop_seasons
      where customer_id in (select public.current_farmer_customer_ids())
    )
  );

drop policy if exists farmer_packages_select on public.service_packages;
create policy farmer_packages_select on public.service_packages
  for select to authenticated
  using (
    organization_id in (select public.current_farmer_org_ids())
    and is_active = true
  );

drop policy if exists farmer_package_items_select on public.service_package_items;
create policy farmer_package_items_select on public.service_package_items
  for select to authenticated
  using (organization_id in (select public.current_farmer_org_ids()));

drop policy if exists farmer_package_enrollments_all on public.package_enrollments;
create policy farmer_package_enrollments_all on public.package_enrollments
  for all to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()))
  with check (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_bookings_update on public.bookings;
create policy farmer_bookings_update on public.bookings
  for update to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()))
  with check (customer_id in (select public.current_farmer_customer_ids()));

-- Org staff policies (if user_org_ids exists)
do $$ begin
  execute $pol$
    create policy org_crop_seasons on public.crop_seasons
      for all to authenticated
      using (organization_id in (select public.user_org_ids()))
      with check (organization_id in (select public.user_org_ids()))
  $pol$;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- request_booking (idempotent)
-- ---------------------------------------------------------------------------

create or replace function public.request_booking(
  p_customer_id uuid,
  p_service_catalog_item_id uuid,
  p_field_id uuid default null,
  p_pricing_unit text default 'hour',
  p_agreed_rate_inr numeric default 0,
  p_estimated_quantity numeric default null,
  p_preferred_date date default null,
  p_preferred_time_window text default null,
  p_gate_note text default null,
  p_notes text default null,
  p_source text default 'mobile',
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_org uuid;
  v_existing uuid;
  v_id uuid;
  v_booking_no text;
  v_unit public.pricing_unit;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if p_customer_id not in (select public.current_farmer_customer_ids()) then
    raise exception 'Forbidden';
  end if;

  if p_idempotency_key is not null then
    select id into v_existing
    from public.bookings
    where customer_id = p_customer_id
      and client_idempotency_key = p_idempotency_key
    limit 1;
    if v_existing is not null then
      return v_existing;
    end if;
  end if;

  select organization_id into v_org from public.customers where id = p_customer_id;
  if v_org is null then
    raise exception 'Customer not found';
  end if;

  v_unit := p_pricing_unit::public.pricing_unit;
  v_booking_no := 'M' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.bookings (
    organization_id,
    booking_no,
    customer_id,
    field_id,
    service_catalog_item_id,
    status,
    pricing_unit,
    agreed_rate_inr,
    estimated_quantity,
    preferred_date,
    preferred_time_window,
    gate_note,
    notes,
    source,
    client_idempotency_key
  ) values (
    v_org,
    v_booking_no,
    p_customer_id,
    p_field_id,
    p_service_catalog_item_id,
    'draft',
    v_unit,
    p_agreed_rate_inr,
    p_estimated_quantity,
    p_preferred_date,
    p_preferred_time_window,
    nullif(trim(coalesce(p_gate_note, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''),
    coalesce(p_source, 'mobile')::public.booking_source,
    p_idempotency_key
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.request_booking(uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) from public;
grant execute on function public.request_booking(uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- create_crop_season + default stages from template
-- ---------------------------------------------------------------------------

create or replace function public.create_crop_season(
  p_field_id uuid,
  p_title text,
  p_crop text,
  p_season_label text,
  p_start_date date default null,
  p_template text default 'kharif_soybean'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_field record;
  v_season_id uuid;
  v_org uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select f.*, c.organization_id as cust_org
  into v_field
  from public.fields f
  join public.customers c on c.id = f.customer_id
  where f.id = p_field_id
    and f.customer_id in (select public.current_farmer_customer_ids());

  if not found then
    raise exception 'Field not found';
  end if;

  v_org := v_field.organization_id;

  insert into public.crop_seasons (
    organization_id, customer_id, field_id, title, crop, season_label, start_date
  ) values (
    v_org,
    v_field.customer_id,
    p_field_id,
    trim(p_title),
    trim(p_crop),
    trim(p_season_label),
    p_start_date
  )
  returning id into v_season_id;

  if p_template = 'kharif_soybean' or p_template is null then
    insert into public.crop_season_stages (organization_id, season_id, position, title, subtitle, status) values
      (v_org, v_season_id, 1, 'Land prep (Rotavator)', 'Soil preparation', 'current'),
      (v_org, v_season_id, 2, 'Seed drill sowing', 'Sowing window', 'upcoming'),
      (v_org, v_season_id, 3, 'Crop spray', 'Mid-season', 'upcoming'),
      (v_org, v_season_id, 4, 'Harvest (Combine)', 'Harvest window', 'upcoming');
  else
    insert into public.crop_season_stages (organization_id, season_id, position, title, status)
    values (v_org, v_season_id, 1, 'Season start', 'current');
  end if;

  return v_season_id;
end;
$$;

revoke all on function public.create_crop_season(uuid, text, text, text, date, text) from public;
grant execute on function public.create_crop_season(uuid, text, text, text, date, text) to authenticated;

-- Link catalogue codes to default stages (best-effort, org-scoped)
create or replace function public.link_season_stages_to_catalog(p_season_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from public.crop_seasons where id = p_season_id;
  update public.crop_season_stages cs
  set service_catalog_item_id = sci.id
  from public.service_catalog_items sci
  where cs.season_id = p_season_id
    and sci.organization_id = v_org
    and (
      (cs.position = 1 and sci.code = 'TRACTOR_ROTAVATOR')
      or (cs.position = 2 and sci.code = 'SEED_DRILL')
      or (cs.position = 3 and sci.code = 'SMALL_TOOL')
      or (cs.position = 4 and sci.code = 'COMBINE')
    );
end;
$$;

grant execute on function public.link_season_stages_to_catalog(uuid) to authenticated;