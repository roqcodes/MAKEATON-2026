-- Seed default Seed Drill catalog service, Seed Drill implements, and tractor compatibility
-- for every organization that does not already have them (idempotent).

do $$
declare
  v_org record;
  v_impl_id uuid;
begin
  for v_org in select id from public.organizations loop
    -- 1. Ensure SEED_DRILL service catalog item exists
    insert into public.service_catalog_items (
      organization_id,
      code,
      name,
      description,
      default_unit,
      default_rate_inr,
      requires_operator,
      requires_tractor,
      is_active
    ) values (
      v_org.id,
      'SEED_DRILL',
      'Seed Drill',
      'Tractor-towed seed drill sowing service',
      'acre',
      900.00,
      true,
      true,
      true
    )
    on conflict (organization_id, code) do nothing;

    -- 2. Ensure core seed drill implements exist for this org
    if not exists (
      select 1 from public.assets
      where organization_id = v_org.id
        and kind = 'implement'
        and registration_no = 'IMP-SD-01'
    ) then
      insert into public.assets (
        organization_id, kind, category, name, registration_no, status,
        make_model, year_of_purchase, show_on_mobile
      ) values (
        v_org.id, 'implement', 'seed_drill', 'Seed Drill SD-01', 'IMP-SD-01', 'available',
        'Shaktiman 9-Tyne', 2024, false
      );
    end if;

    if not exists (
      select 1 from public.assets
      where organization_id = v_org.id
        and kind = 'implement'
        and registration_no = 'IMP-SD-02'
    ) then
      insert into public.assets (
        organization_id, kind, category, name, registration_no, status,
        make_model, year_of_purchase, show_on_mobile
      ) values (
        v_org.id, 'implement', 'seed_drill', 'Seed Drill SD-02', 'IMP-SD-02', 'available',
        'Fieldking 11-Tyne', 2024, false
      );
    end if;

    if not exists (
      select 1 from public.assets
      where organization_id = v_org.id
        and kind = 'implement'
        and registration_no = 'IMP-SD-03'
    ) then
      insert into public.assets (
        organization_id, kind, category, name, registration_no, status,
        make_model, year_of_purchase, show_on_mobile
      ) values (
        v_org.id, 'implement', 'seed_drill', 'Seed Drill SD-03', 'IMP-SD-03', 'available',
        'Dasmesh 9-Tyne', 2025, false
      );
    end if;

    -- 3. Pair all tractors in this org with all seed_drill implements
    for v_impl_id in
      select id from public.assets
      where organization_id = v_org.id
        and kind = 'implement'
        and category = 'seed_drill'
    loop
      insert into public.asset_compatibility (
        organization_id,
        tractor_asset_id,
        implement_asset_id
      )
      select v_org.id, a.id, v_impl_id
      from public.assets a
      where a.organization_id = v_org.id
        and a.kind = 'tractor'
      on conflict (tractor_asset_id, implement_asset_id) do nothing;
    end loop;
  end loop;
end $$;
