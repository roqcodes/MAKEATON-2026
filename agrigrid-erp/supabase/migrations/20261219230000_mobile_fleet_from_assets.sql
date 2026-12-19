-- Mobile app lists ERP fleet (assets), not offline seed catalogue.

alter table public.assets
  add column if not exists mobile_description text,
  add column if not exists mobile_list_rate_inr numeric(14, 2),
  add column if not exists mobile_pricing_unit public.pricing_unit,
  add column if not exists show_on_mobile boolean not null default true;

alter table public.bookings
  add column if not exists asset_id uuid references public.assets (id) on delete set null;

alter table public.bookings
  alter column service_catalog_item_id drop not null;

alter table public.bookings
  drop constraint if exists bookings_service_or_asset;

alter table public.bookings
  add constraint bookings_service_or_asset check (
    service_catalog_item_id is not null or asset_id is not null
  );

drop policy if exists farmer_assets_public_org on public.assets;
create policy farmer_assets_public_org on public.assets
  for select to anon, authenticated
  using (
    show_on_mobile = true
    and status <> 'retired'
    and organization_id in (
      select o.id from public.organizations o
      where o.mobile_catalog_public = true
    )
  );

drop policy if exists farmer_assets_org on public.assets;
create policy farmer_assets_org on public.assets
  for select to authenticated
  using (
    show_on_mobile = true
    and status <> 'retired'
    and organization_id in (select public.current_farmer_org_ids())
  );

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

  select organization_id into v_org from public.customers where id = p_customer_id;
  if v_org is null then
    raise exception 'Customer not found';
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

drop function if exists public.request_booking(uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text);

revoke all on function public.request_booking(uuid, uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) from public;
grant execute on function public.request_booking(uuid, uuid, uuid, uuid, text, numeric, numeric, date, text, text, text, text, text) to authenticated;