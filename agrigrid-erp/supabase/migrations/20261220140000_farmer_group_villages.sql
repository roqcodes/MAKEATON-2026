-- Allow farmer groups (societies) to span multiple villages and tie the leader to an existing farmer.
-- Keeps public.farmer_groups.village_id and leader_name for backward compatibility.

alter table public.farmer_groups
  add column if not exists leader_customer_id uuid references public.customers (id) on delete set null;

create table if not exists public.farmer_group_villages (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  farmer_group_id uuid not null references public.farmer_groups (id) on delete cascade,
  village_id uuid not null references public.villages (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (farmer_group_id, village_id)
);

create index if not exists idx_farmer_group_villages_org_village
  on public.farmer_group_villages (organization_id, village_id);

-- Backfill existing single-village links into the junction table.
insert into public.farmer_group_villages (organization_id, farmer_group_id, village_id)
select organization_id, id, village_id
from public.farmer_groups
where village_id is not null
on conflict (farmer_group_id, village_id) do nothing;

alter table public.farmer_group_villages enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'farmer_group_villages'
      and policyname = 'org_scope_farmer_group_villages'
  ) then
    execute 'create policy org_scope_farmer_group_villages on public.farmer_group_villages for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))';
  end if;
end $$;
