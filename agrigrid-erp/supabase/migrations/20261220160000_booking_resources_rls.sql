-- Fix RLS on booking_resources (and operator_availability) so staff can allocate/reallocate
-- and cancel booking slots via allocate_booking_resources / cancel_booking RPCs and direct queries.

alter table public.booking_resources enable row level security;
alter table public.operator_availability enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'booking_resources',
    'operator_availability'
  ]
  loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = t
        and policyname = format('org_scope_%s', t)
    ) then
      execute format(
        'create policy org_scope_%I on public.%I for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))',
        t, t
      );
    end if;
  end loop;
end $$;
