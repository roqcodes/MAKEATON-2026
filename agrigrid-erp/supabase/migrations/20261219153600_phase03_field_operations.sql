-- Phase 03: Field Operations
-- Builds on Phase 00 core + Phase 02 + Phase 04 migrations.

-- ---------------------------------------------------------------------------
-- 1. Extend farmer_confirmations with method & dispute notes
-- ---------------------------------------------------------------------------

alter table public.farmer_confirmations
  add column if not exists farmer_name text,
  add column if not exists method text not null default 'manual'
    check (method in ('otp', 'signature', 'manual')),
  add column if not exists otp_verified boolean not null default false,
  add column if not exists disputed_notes text;

-- ---------------------------------------------------------------------------
-- 2. Job evidence (Storage paths) & straw reaper follow-ups
-- ---------------------------------------------------------------------------

create table if not exists public.job_evidence (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  storage_path text not null,
  caption text,
  uploaded_by uuid references auth.users (id),
  uploaded_at timestamptz not null default now()
);

create table if not exists public.straw_reaper_followups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  source_work_order_id uuid not null references public.work_orders (id) on delete cascade,
  field_id uuid references public.fields (id),
  customer_id uuid not null references public.customers (id),
  status text not null default 'suggested'
    check (status in ('suggested', 'booked', 'declined')),
  suggested_booking_id uuid references public.bookings (id),
  created_at timestamptz not null default now(),
  unique (source_work_order_id)
);

-- Compatibility view matching Phase 03 prompt terminology
create or replace view public.job_measurements as
select * from public.field_measurements;

-- ---------------------------------------------------------------------------
-- 3. Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.work_order_events enable row level security;
alter table public.meter_readings enable row level security;
alter table public.field_measurements enable row level security;
alter table public.farmer_confirmations enable row level security;
alter table public.job_evidence enable row level security;
alter table public.straw_reaper_followups enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'work_order_events',
    'meter_readings',
    'field_measurements',
    'farmer_confirmations',
    'job_evidence',
    'straw_reaper_followups'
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
