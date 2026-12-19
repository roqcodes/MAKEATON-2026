-- Email/password farmer login: store email on customers and claim by email.

alter table public.customers
  add column if not exists email text;

create unique index if not exists customers_org_email_unique
  on public.customers (organization_id, lower(email))
  where email is not null;

create or replace function public.claim_farmer_profile_by_email(p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated';
  end if;
  if v_email not like '%@%' then
    raise exception 'Invalid email';
  end if;

  update public.customers
  set auth_user_id = (select auth.uid()),
      updated_at = now()
  where auth_user_id is null
    and email is not null
    and lower(email) = v_email
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.claim_farmer_profile_by_email(text) from public;
grant execute on function public.claim_farmer_profile_by_email(text) to authenticated;
