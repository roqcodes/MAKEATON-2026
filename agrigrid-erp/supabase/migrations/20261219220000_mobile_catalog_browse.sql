-- Farmer mobile: browse active service catalogue before/without customer-org link.

alter table public.organizations
  add column if not exists mobile_catalog_public boolean not null default true;

create policy farmer_catalog_public_org on public.service_catalog_items
  for select to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.organizations o
      where o.id = service_catalog_items.organization_id
        and o.mobile_catalog_public = true
    )
  );