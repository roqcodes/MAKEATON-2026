-- Real farmer accounts: address columns, self-serve profile, field writes.
-- Run in the Supabase SQL editor after earlier farmer migrations.

alter table public.customers
  add column if not exists address_line1 text,
  add column if not exists state_iso text,
  add column if not exists state_name text,
  add column if not exists city_name text;

create or replace function public.upsert_my_farmer_profile(
  p_display_name text,
  p_phone text,
  p_address_line1 text,
  p_state_iso text,
  p_state_name text,
  p_city_name text,
  p_language text,
  p_organization_id uuid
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
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if length(trim(coalesce(p_display_name, ''))) < 2 then
    raise exception 'Name required';
  end if;

  select email into v_email from auth.users where id = v_uid;

  select id into v_id
  from public.customers
  where auth_user_id = v_uid
  limit 1;

  if v_id is null and v_email is not null then
    update public.customers
    set auth_user_id = v_uid,
        updated_at = now()
    where auth_user_id is null
      and email is not null
      and lower(email) = lower(v_email)
    returning id into v_id;
  end if;

  if v_id is null then
    v_org := p_organization_id;
    if v_org is null or not exists (select 1 from public.organizations where id = v_org) then
      select id into v_org from public.organizations order by created_at limit 1;
    end if;
    if v_org is null then
      raise exception 'No organization configured';
    end if;

    insert into public.customers (
      organization_id,
      kind,
      display_name,
      phone,
      email,
      language_preference,
      address_line1,
      state_iso,
      state_name,
      city_name,
      auth_user_id
    ) values (
      v_org,
      'farmer',
      trim(p_display_name),
      nullif(trim(coalesce(p_phone, '')), ''),
      v_email,
      coalesce(nullif(trim(coalesce(p_language, '')), ''), 'hi'),
      nullif(trim(coalesce(p_address_line1, '')), ''),
      nullif(trim(coalesce(p_state_iso, '')), ''),
      nullif(trim(coalesce(p_state_name, '')), ''),
      nullif(trim(coalesce(p_city_name, '')), ''),
      v_uid
    )
    returning id into v_id;
  else
    update public.customers
    set display_name = trim(p_display_name),
        phone = nullif(trim(coalesce(p_phone, '')), ''),
        email = coalesce(email, v_email),
        language_preference = coalesce(nullif(trim(coalesce(p_language, '')), ''), language_preference),
        address_line1 = nullif(trim(coalesce(p_address_line1, '')), ''),
        state_iso = nullif(trim(coalesce(p_state_iso, '')), ''),
        state_name = nullif(trim(coalesce(p_state_name, '')), ''),
        city_name = nullif(trim(coalesce(p_city_name, '')), ''),
        updated_at = now()
    where id = v_id
      and auth_user_id = v_uid;
  end if;

  return v_id;
end;
$$;

revoke all on function public.upsert_my_farmer_profile(text, text, text, text, text, text, text, uuid) from public;
grant execute on function public.upsert_my_farmer_profile(text, text, text, text, text, text, text, uuid) to authenticated;

drop policy if exists farmer_customer_update on public.customers;
create policy farmer_customer_update on public.customers
  for update to authenticated
  using (auth_user_id = (select auth.uid()))
  with check (auth_user_id = (select auth.uid()));

drop policy if exists farmer_fields_insert on public.fields;
create policy farmer_fields_insert on public.fields
  for insert to authenticated
  with check (
    customer_id in (select public.current_farmer_customer_ids())
    and organization_id in (select public.current_farmer_org_ids())
  );

drop policy if exists farmer_fields_update on public.fields;
create policy farmer_fields_update on public.fields
  for update to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()))
  with check (customer_id in (select public.current_farmer_customer_ids()));

drop policy if exists farmer_fields_delete on public.fields;
create policy farmer_fields_delete on public.fields
  for delete to authenticated
  using (customer_id in (select public.current_farmer_customer_ids()));
