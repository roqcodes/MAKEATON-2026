-- Link a Supabase Auth user to Dharti Agri Rentals (run in SQL Editor).
-- Replace the email before running.

-- Required once per project (fixes circular RLS on organization_members)
drop policy if exists members_read_own on public.organization_members;
create policy members_read_own on public.organization_members
  for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.organizations (
  id, name, slug, timezone, bigha_district_label, bigha_to_acre_factor, gst_farm_hire_zero_rated
) values (
  'a1111111-1111-4111-8111-111111111111',
  'Dharti Agri Rentals',
  'dharti-agri',
  'Asia/Kolkata',
  'Indore (MP)',
  0.625,
  true
) on conflict (id) do nothing;

insert into public.organization_members (organization_id, user_id, role, is_active)
select
  'a1111111-1111-4111-8111-111111111111',
  id,
  'owner',
  true
from auth.users
where email = 'admin@agrigrid.com'
on conflict (organization_id, user_id) do update
set role = excluded.role, is_active = true;