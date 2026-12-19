-- Copy-paste into Supabase → SQL → Run (fixes empty Fleet tab in mobile app).

alter table public.organizations
  add column if not exists mobile_catalog_public boolean not null default true;

alter table public.assets
  add column if not exists mobile_description text,
  add column if not exists mobile_list_rate_inr numeric(14, 2),
  add column if not exists mobile_pricing_unit public.pricing_unit,
  add column if not exists show_on_mobile boolean not null default true,
  add column if not exists image_data_url text,
  add column if not exists image_url text;

update public.assets set show_on_mobile = true where show_on_mobile is not true;

drop policy if exists farmer_assets_public_org on public.assets;
create policy farmer_assets_public_org on public.assets
  for select to anon, authenticated
  using (
    coalesce(show_on_mobile, true) = true
    and status <> 'retired'
    and organization_id in (
      select o.id from public.organizations o where coalesce(o.mobile_catalog_public, true) = true
    )
  );

drop function if exists public.list_mobile_fleet(uuid);

create function public.list_mobile_fleet(p_organization_id uuid)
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
    a.id, a.kind, a.category, a.name, a.registration_no, a.sku, a.status,
    a.make_model, a.mobile_description, a.mobile_list_rate_inr, a.mobile_pricing_unit,
    a.daily_rate_inr, a.qty_available, a.image_url, a.image_data_url
  from public.assets a
  inner join public.organizations o on o.id = a.organization_id
  where a.organization_id = p_organization_id
    and coalesce(a.show_on_mobile, true) = true
    and a.status <> 'retired'
    and coalesce(o.mobile_catalog_public, true) = true
  order by a.name;
$$;

revoke all on function public.list_mobile_fleet(uuid) from public;
grant execute on function public.list_mobile_fleet(uuid) to anon, authenticated;

-- Sanity check (should be >= your tractor count):
select public.list_mobile_fleet('a1111111-1111-4111-8111-111111111111'::uuid);