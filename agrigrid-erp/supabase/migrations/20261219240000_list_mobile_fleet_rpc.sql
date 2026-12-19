-- Reliable mobile fleet listing (bypasses assets RLS for public yard browse).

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
  order by a.name;
$$;

revoke all on function public.list_mobile_fleet(uuid) from public;
grant execute on function public.list_mobile_fleet(uuid) to anon, authenticated;