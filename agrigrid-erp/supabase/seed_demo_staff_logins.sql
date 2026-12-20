-- Demo staff logins (AgriGrid)
-- Prefer: npm run staff:seed (uses Auth Admin API — most reliable).
-- This SQL is a fallback if you cannot run the script.
--
-- PASSWORDS (copy exactly):
--   operator@agrigrid.com   -> FieldApp2026!
--   dispatcher@agrigrid.com -> Dispatch2026!
--   mechanic@agrigrid.com   -> Workshop2026!

-- Check existing:
-- select email, email_confirmed_at from auth.users
-- where email in ('operator@agrigrid.com','dispatcher@agrigrid.com','mechanic@agrigrid.com');
  
create extension if not exists pgcrypto;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token,
  is_sso_user, is_anonymous
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  v.email,
  crypt(v.password, gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', v.full_name),
  now(), now(), '', '', '', '',
  false, false
from (values
  ('operator@agrigrid.com',   'FieldApp2026!',  'Ravi Operator'),
  ('dispatcher@agrigrid.com', 'Dispatch2026!',  'Sita Dispatcher'),
  ('mechanic@agrigrid.com',   'Workshop2026!',  'Imran Mechanic')
) as v(email, password, full_name)
where not exists (select 1 from auth.users u where lower(u.email) = lower(v.email));

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  u.email,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email',
  now(), now(), now()
from auth.users u
where u.email in ('operator@agrigrid.com', 'dispatcher@agrigrid.com', 'mechanic@agrigrid.com')
  and not exists (
    select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email'
  );

-- Reset password if user exists but login still fails (run per email):
-- update auth.users
-- set encrypted_password = crypt('FieldApp2026!', gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now())
-- where email = 'operator@agrigrid.com';

insert into public.organization_members (organization_id, user_id, role, is_active)
select 'a1111111-1111-4111-8111-111111111111', u.id, v.role, true
from auth.users u
join (values
  ('operator@agrigrid.com',   'operator'::public.org_role),
  ('dispatcher@agrigrid.com', 'dispatcher'::public.org_role),
  ('mechanic@agrigrid.com',   'mechanic'::public.org_role)
) as v(email, role) on lower(u.email) = lower(v.email)
on conflict (organization_id, user_id) do update
set role = excluded.role, is_active = true;