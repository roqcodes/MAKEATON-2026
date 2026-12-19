-- Farmer mobile app: link auth.users to customers + scoped RLS (anon JWT, no service role).

alter table public.customers
  add column if not exists auth_user_id uuid references auth.users (id) on delete set null;

create unique index if not exists customers_auth_user_id_unique
  on public.customers (auth_user_id)
  where auth_user_id is not null;

create or replace function public.current_farmer_customer_ids()
returns setof uuid
language sql
stable
security invoker
set search_path = public
as $$
  select id from public.customers
  where auth_user_id = (select auth.uid());
$$;

create or replace function public.current_farmer_org_ids()
returns setof uuid
language sql
stable
security invoker
set search_path = public
as $$
  select organization_id from public.customers
  where auth_user_id = (select auth.uid());
$$;

-- First-login: match seeded customer by normalized phone (10-digit India).
create or replace function public.claim_farmer_profile(p_phone text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_norm text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated';
  end if;
  if length(v_norm) < 10 then
    raise exception 'Invalid phone';
  end if;

  update public.customers
  set auth_user_id = (select auth.uid()),
      updated_at = now()
  where auth_user_id is null
    and right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) = v_norm
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.claim_farmer_profile(text) from public;
grant execute on function public.claim_farmer_profile(text) to authenticated;

create policy farmer_customer_self on public.customers
  for select to authenticated
  using (auth_user_id = (select auth.uid()));

create policy farmer_fields_select on public.fields
  for select to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));

create policy farmer_bookings_select on public.bookings
  for select to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));

create policy farmer_bookings_insert on public.bookings
  for insert to authenticated
  with check (customer_id in (select public.current_farmer_customer_ids()));

create policy farmer_invoices_select on public.invoices
  for select to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));

alter table public.service_catalog_items enable row level security;

create policy farmer_catalog_select on public.service_catalog_items
  for select to authenticated
  using (
    organization_id in (select public.current_farmer_org_ids())
    and is_active = true
  );

create policy org_catalog_member on public.service_catalog_items
  for all to authenticated
  using (organization_id in (select public.user_org_ids()))
  with check (organization_id in (select public.user_org_ids()));

create policy farmer_villages_select on public.villages
  for select to authenticated
  using (organization_id in (select public.current_farmer_org_ids()));