-- Link the signed-in farmer automatically and save fields without client-side RLS failures.

create or replace function public.current_farmer_customer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.customers
  where auth_user_id = (select auth.uid());
$$;

create or replace function public.current_farmer_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.customers
  where auth_user_id = (select auth.uid());
$$;

revoke all on function public.current_farmer_customer_ids() from public;
revoke all on function public.current_farmer_org_ids() from public;
grant execute on function public.current_farmer_customer_ids() to authenticated;
grant execute on function public.current_farmer_org_ids() to authenticated;

create or replace function public.ensure_my_farmer_customer(
  p_display_name text default null,
  p_phone text default null,
  p_organization_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_org uuid;
  v_email text;
  v_name text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_id
  from public.customers
  where auth_user_id = v_uid
  limit 1;
  if v_id is not null then
    return v_id;
  end if;

  select email into v_email from auth.users where id = v_uid;

  if v_email is not null then
    update public.customers
    set auth_user_id = v_uid,
        updated_at = now()
    where auth_user_id is null
      and email is not null
      and lower(email) = lower(v_email)
    returning id into v_id;
    if v_id is not null then
      return v_id;
    end if;
  end if;

  v_org := p_organization_id;
  if v_org is null or not exists (select 1 from public.organizations where id = v_org) then
    select id into v_org from public.organizations order by created_at limit 1;
  end if;
  if v_org is null then
    raise exception 'No organization configured';
  end if;

  v_name := nullif(trim(coalesce(p_display_name, '')), '');
  if v_name is null and v_email is not null then
    v_name := split_part(v_email, '@', 1);
  end if;
  if v_name is null or length(v_name) < 2 then
    v_name := 'Farmer';
  end if;

  insert into public.customers (
    organization_id,
    kind,
    display_name,
    phone,
    email,
    language_preference,
    auth_user_id
  ) values (
    v_org,
    'farmer',
    v_name,
    nullif(trim(coalesce(p_phone, '')), ''),
    v_email,
    'hi',
    v_uid
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.ensure_my_farmer_customer(text, text, uuid) from public;
grant execute on function public.ensure_my_farmer_customer(text, text, uuid) to authenticated;

create or replace function public.save_my_field(
  p_label text,
  p_crop_name text,
  p_area_acres numeric,
  p_entered_bigha numeric,
  p_bigha_factor numeric,
  p_soil_note text default null,
  p_access_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
  v_org uuid;
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated';
  end if;
  if length(trim(coalesce(p_label, ''))) < 1 then
    raise exception 'Field name is required';
  end if;
  if p_area_acres is null or p_area_acres <= 0 then
    raise exception 'Area must be greater than zero';
  end if;

  v_customer := public.ensure_my_farmer_customer(null, null, null);
  select organization_id into v_org from public.customers where id = v_customer;

  insert into public.fields (
    organization_id,
    customer_id,
    label,
    area_acres,
    entered_unit,
    entered_value,
    bigha_factor_used,
    crop_season,
    soil_note,
    access_note
  ) values (
    v_org,
    v_customer,
    trim(p_label),
    p_area_acres,
    'bigha',
    p_entered_bigha,
    p_bigha_factor,
    nullif(trim(coalesce(p_crop_name, '')), ''),
    nullif(trim(coalesce(p_soil_note, '')), ''),
    nullif(trim(coalesce(p_access_note, '')), '')
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.save_my_field(text, text, numeric, numeric, numeric, text, text) from public;
grant execute on function public.save_my_field(text, text, numeric, numeric, numeric, text, text) to authenticated;

drop policy if exists farmer_fields_insert on public.fields;
create policy farmer_fields_insert on public.fields
  for insert to authenticated
  with check (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_fields_update on public.fields;
create policy farmer_fields_update on public.fields
  for update to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()))
  with check (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_fields_delete on public.fields;
create policy farmer_fields_delete on public.fields
  for delete to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_fields_select on public.fields;
create policy farmer_fields_select on public.fields
  for select to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));
