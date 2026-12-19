-- Separate self-service tool rentals (public.tool_rentals) from operated
-- field services (public.bookings + work_orders).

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

  if coalesce(v_asset.qty_available, 0) <= 0 then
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

  return v_rental_id;
end;
$$;

revoke all on function public.request_tool_rental(uuid, uuid, integer, date) from public;
grant execute on function public.request_tool_rental(uuid, uuid, integer, date) to authenticated;
