-- Comprehensive ERP <-> Mobile sync fixes:
--   1. Ensure all tools (kind = 'tool') are visible on mobile (show_on_mobile = true).
--   2. Add farmer SELECT RLS policy on tool_rentals + ensure org_scope_tool_rentals exists.
--   3. Update list_mobile_fleet to return deposit_inr for tools.
--   4. Update request_tool_rental to validate live active rentals against qty_total and sync assets.qty_available.
--   5. Add cancel_tool_rental RPC for both farmers (reserved only) and org staff, syncing qty_available.
--   6. Update request_booking to auto-populate village_id from field/customer so ERP travel buffers & village labels work.

-- 1. Ensure tools show up on mobile catalog
update public.assets
set show_on_mobile = true
where kind = 'tool'
  and coalesce(show_on_mobile, false) = false
  and status <> 'retired';

-- 2. tool_rentals RLS for farmers & staff
alter table public.tool_rentals enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'tool_rentals'
      and policyname = 'farmer_tool_rentals_select'
  ) then
    execute 'create policy farmer_tool_rentals_select on public.tool_rentals for select to authenticated using (customer_id in (select public.current_farmer_customer_ids()))';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'tool_rentals'
      and policyname = 'org_scope_tool_rentals'
  ) then
    execute 'create policy org_scope_tool_rentals on public.tool_rentals for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))';
  end if;
end $$;

-- 3. list_mobile_fleet with deposit_inr
drop function if exists public.list_mobile_fleet(uuid);

create or replace function public.list_mobile_fleet(p_organization_id uuid)
returns table (
  id uuid,
  kind public.asset_kind,
  category text,
  name text,
  registration_no text,
  sku text,
  status public.asset_status,
  make_model text,
  mobile_description text,
  mobile_list_rate_inr numeric,
  mobile_pricing_unit public.pricing_unit,
  daily_rate_inr numeric,
  deposit_inr numeric,
  qty_available integer,
  image_url text,
  image_data_url text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    a.id,
    a.kind,
    a.category,
    a.name,
    a.registration_no,
    a.sku,
    a.status,
    a.make_model,
    a.mobile_description,
    a.mobile_list_rate_inr,
    a.mobile_pricing_unit,
    a.daily_rate_inr,
    a.deposit_inr,
    a.qty_available,
    a.image_url,
    a.image_data_url
  from public.assets a
  inner join public.organizations o on o.id = a.organization_id
  where a.organization_id = p_organization_id
    and coalesce(a.show_on_mobile, true) = true
    and a.status <> 'retired'
    and (
      coalesce(o.mobile_catalog_public, true) = true
      or p_organization_id in (select public.current_farmer_org_ids())
      or p_organization_id in (select public.user_org_ids())
    )
  order by a.kind, a.name;
$$;

revoke all on function public.list_mobile_fleet(uuid) from public;
grant execute on function public.list_mobile_fleet(uuid) to anon, authenticated;

-- 4. request_tool_rental with real stock check and qty_available sync
create or replace function public.request_tool_rental(
  p_customer_id uuid,
  p_asset_id uuid,
  p_days integer default 1,
  p_pickup_date date default current_date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer public.customers%rowtype;
  v_asset public.assets%rowtype;
  v_is_org_member boolean;
  v_active_count integer;
  v_qty_total integer;
  v_available integer;
  v_rental_id uuid;
  v_checkout_at timestamptz;
  v_due_back_at timestamptz;
  v_days integer;
begin
  v_days := greatest(coalesce(p_days, 1), 1);

  select * into v_customer from public.customers where id = p_customer_id;
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;

  select exists(
    select 1 from public.organization_members
    where organization_id = v_customer.organization_id
      and user_id = auth.uid()
      and is_active
  ) into v_is_org_member;

  if v_customer.auth_user_id is distinct from auth.uid() and not v_is_org_member then
    raise exception 'UNAUTHORIZED: Not allowed to reserve tools for this customer';
  end if;

  select * into v_asset from public.assets where id = p_asset_id for update;
  if not found or v_asset.kind <> 'tool' then
    raise exception 'TOOL_NOT_FOUND: Selected item is not a rentable tool';
  end if;

  if v_asset.organization_id <> v_customer.organization_id then
    raise exception 'ORGANIZATION_MISMATCH';
  end if;

  v_qty_total := greatest(coalesce(v_asset.qty_total, 1), 1);
  select count(*)::integer into v_active_count
  from public.tool_rentals
  where organization_id = v_customer.organization_id
    and asset_id = v_asset.id
    and status in ('reserved', 'checked_out', 'overdue');

  v_available := greatest(v_qty_total - coalesce(v_active_count, 0), 0);
  if v_available <= 0 then
    raise exception 'OUT_OF_STOCK: This tool is currently out of stock';
  end if;

  v_checkout_at := coalesce(p_pickup_date, current_date)::timestamptz + interval '9 hours';
  v_due_back_at := v_checkout_at + make_interval(days => v_days);

  insert into public.tool_rentals (
    organization_id,
    asset_id,
    customer_id,
    status,
    daily_rate_inr,
    deposit_inr,
    checked_out_at,
    due_back_at,
    late_fee_inr
  ) values (
    v_customer.organization_id,
    v_asset.id,
    v_customer.id,
    'reserved',
    coalesce(v_asset.daily_rate_inr, v_asset.mobile_list_rate_inr, 0),
    coalesce(v_asset.deposit_inr, 0),
    v_checkout_at,
    v_due_back_at,
    0
  )
  returning id into v_rental_id;

  update public.assets
  set qty_available = greatest(v_available - 1, 0),
      status = case when greatest(v_available - 1, 0) = 0 then 'allocated'::public.asset_status else 'available'::public.asset_status end,
      updated_at = now()
  where id = v_asset.id;

  return v_rental_id;
end;
$$;

revoke all on function public.request_tool_rental(uuid, uuid, integer, date) from public;
grant execute on function public.request_tool_rental(uuid, uuid, integer, date) to authenticated;

-- 5. cancel_tool_rental RPC (farmers can cancel their own reserved requests; staff can cancel reserved/checked_out)
create or replace function public.cancel_tool_rental(p_rental_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rental public.tool_rentals%rowtype;
  v_customer public.customers%rowtype;
  v_is_org_member boolean;
  v_qty_total integer;
  v_active_count integer;
  v_next_avail integer;
begin
  select * into v_rental from public.tool_rentals where id = p_rental_id for update;
  if not found then
    raise exception 'RENTAL_NOT_FOUND';
  end if;

  select * into v_customer from public.customers where id = v_rental.customer_id;

  select exists(
    select 1 from public.organization_members
    where organization_id = v_rental.organization_id
      and user_id = auth.uid()
      and is_active
  ) into v_is_org_member;

  if not v_is_org_member then
    if v_customer.auth_user_id is distinct from auth.uid() then
      raise exception 'UNAUTHORIZED';
    end if;
    if v_rental.status <> 'reserved' then
      raise exception 'CANNOT_CANCEL: Only reserved tool requests can be cancelled by farmer';
    end if;
  end if;

  if v_rental.status in ('returned', 'cancelled') then
    return jsonb_build_object('rental_id', p_rental_id, 'status', v_rental.status::text);
  end if;

  update public.tool_rentals
  set status = 'cancelled'
  where id = p_rental_id;

  select greatest(coalesce(qty_total, 1), 1) into v_qty_total
  from public.assets where id = v_rental.asset_id for update;

  select count(*)::integer into v_active_count
  from public.tool_rentals
  where organization_id = v_rental.organization_id
    and asset_id = v_rental.asset_id
    and status in ('reserved', 'checked_out', 'overdue');

  v_next_avail := least(v_qty_total, greatest(v_qty_total - coalesce(v_active_count, 0), 0));
  update public.assets
  set qty_available = v_next_avail,
      status = case when v_next_avail = 0 then 'allocated'::public.asset_status else 'available'::public.asset_status end,
      updated_at = now()
  where id = v_rental.asset_id;

  return jsonb_build_object('rental_id', p_rental_id, 'status', 'cancelled');
end;
$$;

revoke all on function public.cancel_tool_rental(uuid) from public;
grant execute on function public.cancel_tool_rental(uuid) to authenticated;

-- 6. request_booking populates village_id from field (or customer fallback)
create or replace function public.request_booking(
  p_customer_id uuid,
  p_service_catalog_item_id uuid default null,
  p_asset_id uuid default null,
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
  v_village_id uuid;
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

  if (p_service_catalog_item_id is null) = (p_asset_id is null) then
    raise exception 'Provide either service catalogue item or fleet asset';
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

  select organization_id, village_id into v_org, v_village_id
  from public.customers
  where id = p_customer_id;

  if v_org is null then
    raise exception 'Customer not found';
  end if;

  if p_field_id is not null then
    select coalesce(f.village_id, v_village_id) into v_village_id
    from public.fields f
    where f.id = p_field_id and f.customer_id = p_customer_id;
  end if;

  if p_asset_id is not null then
    if not exists (
      select 1 from public.assets a
      where a.id = p_asset_id
        and a.organization_id = v_org
        and a.show_on_mobile = true
        and a.status <> 'retired'
    ) then
      raise exception 'Fleet asset not available';
    end if;
  end if;

  if p_service_catalog_item_id is not null then
    if not exists (
      select 1 from public.service_catalog_items sci
      where sci.id = p_service_catalog_item_id
        and sci.organization_id = v_org
        and sci.is_active = true
    ) then
      raise exception 'Service not found';
    end if;
  end if;

  v_unit := p_pricing_unit::public.pricing_unit;
  v_booking_no := 'M' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.bookings (
    organization_id,
    booking_no,
    customer_id,
    field_id,
    village_id,
    service_catalog_item_id,
    asset_id,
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
    v_village_id,
    p_service_catalog_item_id,
    p_asset_id,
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

revoke all on function public.request_booking(uuid, uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) from public;
grant execute on function public.request_booking(uuid, uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) to authenticated;
