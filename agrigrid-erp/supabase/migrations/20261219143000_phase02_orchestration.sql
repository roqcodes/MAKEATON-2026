-- Phase 02: Resource Orchestration
-- Builds on Phase 00 core + Phase 04 fleet migrations.

-- ---------------------------------------------------------------------------
-- 1. Extend bookings & operators
-- ---------------------------------------------------------------------------

alter table public.bookings
  add column if not exists season text not null default 'Kharif 2026',
  add column if not exists weather_note text,
  add column if not exists service_request_id uuid,
  add column if not exists confirmed_at timestamptz,
  add column if not exists group_discount_bps integer not null default 0;

alter table public.operators
  add column if not exists skills text[] not null default '{}',
  add column if not exists home_village_id uuid references public.villages (id);

-- Prevent operator double-booking via exclusion constraint
alter table public.booking_resources
  drop constraint if exists booking_resources_operator_overlap;
alter table public.booking_resources
  add constraint booking_resources_operator_overlap
  exclude using gist (
    operator_id with =,
    allocated_range with &&
  ) where (operator_id is not null and allocated_range is not null);

-- ---------------------------------------------------------------------------
-- 2. Phase 02 orchestration tables
-- ---------------------------------------------------------------------------

create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  from_status public.booking_status,
  to_status public.booking_status not null,
  reason text,
  actor_id uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.booking_confirmations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  locale text not null default 'hi',
  channel text not null default 'whatsapp_manual',
  message_text text not null,
  sent_at timestamptz not null default now()
);

create table if not exists public.price_quote_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  pricing_unit public.pricing_unit not null,
  quantity numeric(12, 4) not null,
  base_rate_inr numeric(14, 2) not null,
  discount_bps integer not null default 0,
  final_rate_inr numeric(14, 2) not null,
  total_inr numeric(14, 2) not null,
  group_agreement_label text,
  created_at timestamptz not null default now()
);

create table if not exists public.scheduling_conflicts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  resource_type text not null check (resource_type in ('machine', 'implement', 'operator')),
  resource_id uuid not null,
  requested_range tstzrange not null,
  reason text not null,
  detected_at timestamptz not null default now()
);

create or replace view public.resource_reservations as
select
  id,
  organization_id,
  booking_id,
  asset_id,
  operator_id,
  role,
  allocated_range
from public.booking_resources;

-- ---------------------------------------------------------------------------
-- 3. Server-transactional allocation RPC
-- ---------------------------------------------------------------------------

create or replace function public.allocate_booking_resources(
  p_booking_id uuid,
  p_machine_id uuid,
  p_implement_id uuid,
  p_operator_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_travel_buffer_minutes integer default 30
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_machine public.assets%rowtype;
  v_range tstzrange;
  v_compatible boolean;
  v_conflict boolean;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;

  select * into v_machine from public.assets where id = p_machine_id;
  if not found or v_machine.status in ('breakdown', 'retired') then
    raise exception 'MACHINE_UNAVAILABLE';
  end if;

  if p_implement_id is not null then
    if v_machine.kind <> 'tractor' then
      raise exception 'COMPATIBILITY_ERROR: Only tractors can pair with implements';
    end if;

    select exists(
      select 1 from public.asset_compatibility
      where tractor_asset_id = p_machine_id
        and implement_asset_id = p_implement_id
    ) into v_compatible;

    if not v_compatible then
      raise exception 'COMPATIBILITY_ERROR: Incompatible machine and implement pair';
    end if;
  end if;

  v_range := tstzrange(
    p_starts_at - make_interval(mins => greatest(p_travel_buffer_minutes, 0)),
    p_ends_at,
    '[)'
  );

  select exists(
    select 1 from public.booking_resources
    where asset_id = p_machine_id
      and allocated_range && v_range
  ) into v_conflict;

  if v_conflict then
    insert into public.scheduling_conflicts (
      organization_id, booking_id, resource_type, resource_id, requested_range, reason
    ) values (
      v_booking.organization_id, p_booking_id, 'machine', p_machine_id, v_range,
      'Overlapping reservation including travel buffer'
    );
    raise exception 'SCHEDULE_CONFLICT: Machine already reserved in requested window';
  end if;

  if p_operator_id is not null then
    select exists(
      select 1 from public.booking_resources
      where operator_id = p_operator_id
        and allocated_range && v_range
    ) into v_conflict;

    if v_conflict then
      insert into public.scheduling_conflicts (
        organization_id, booking_id, resource_type, resource_id, requested_range, reason
      ) values (
        v_booking.organization_id, p_booking_id, 'operator', p_operator_id, v_range,
        'Operator already assigned in requested window'
      );
      raise exception 'SCHEDULE_CONFLICT: Operator already assigned in requested window';
    end if;
  end if;

  delete from public.booking_resources where booking_id = p_booking_id;

  insert into public.booking_resources (organization_id, booking_id, asset_id, operator_id, role, allocated_range)
  values (v_booking.organization_id, p_booking_id, p_machine_id, p_operator_id, 'primary', v_range);

  if p_implement_id is not null then
    insert into public.booking_resources (organization_id, booking_id, asset_id, role, allocated_range)
    values (v_booking.organization_id, p_booking_id, p_implement_id, 'implement', v_range);
  end if;

  update public.bookings
  set status = 'scheduled',
      scheduled_start = p_starts_at,
      scheduled_end = p_ends_at,
      travel_buffer_minutes = greatest(p_travel_buffer_minutes, 0),
      version = version + 1
  where id = p_booking_id;

  insert into public.booking_status_history (organization_id, booking_id, from_status, to_status, reason)
  values (v_booking.organization_id, p_booking_id, v_booking.status, 'scheduled', 'Allocated via schedule board');

  return jsonb_build_object(
    'booking_id', p_booking_id,
    'status', 'scheduled',
    'starts_at', p_starts_at,
    'ends_at', p_ends_at,
    'travel_buffer_minutes', greatest(p_travel_buffer_minutes, 0)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. RLS for Phase 02 tables
-- ---------------------------------------------------------------------------

alter table public.booking_status_history enable row level security;
alter table public.booking_confirmations enable row level security;
alter table public.price_quote_lines enable row level security;
alter table public.scheduling_conflicts enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'booking_status_history',
    'booking_confirmations',
    'price_quote_lines',
    'scheduling_conflicts'
  ]
  loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = format('org_scope_%s', t)
    ) then
      execute format(
        'create policy org_scope_%I on public.%I for all to authenticated using (organization_id in (select public.user_org_ids())) with check (organization_id in (select public.user_org_ids()))',
        t, t
      );
    end if;
  end loop;
end $$;
