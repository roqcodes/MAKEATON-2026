-- Phase 05: Financial Management
-- Builds on Phase 00 core + Phase 02 + Phase 04 migrations.
-- Rule: Never use float for money. All amounts use numeric(14,2) INR.

-- ---------------------------------------------------------------------------
-- 1. Pricing rate cards
-- ---------------------------------------------------------------------------

create table if not exists public.rate_cards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  service_catalog_item_id uuid references public.service_catalog_items (id) on delete set null,
  sku text not null,
  label text not null,
  unit public.pricing_unit not null,
  rate_inr numeric(14, 2) not null check (rate_inr >= 0),
  tax_rate_pct numeric(5, 2) not null default 0.00,
  effective_from date not null default current_date,
  effective_to date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, sku, effective_from)
);

-- ---------------------------------------------------------------------------
-- 2. Extend invoice_items & invoices for immutable tax snapshots
-- ---------------------------------------------------------------------------

alter table public.invoices
  add column if not exists season text not null default 'Kharif 2026',
  add column if not exists is_consolidated boolean not null default false,
  add column if not exists paid_inr numeric(14, 2) not null default 0.00,
  add column if not exists tax_profile_label text not null default 'farm_hire_zero_rated',
  add column if not exists issued_at timestamptz;

alter table public.invoice_items
  add column if not exists tax_rate_pct numeric(5, 2) not null default 0.00,
  add column if not exists tax_amount_inr numeric(14, 2) not null default 0.00,
  add column if not exists discount_inr numeric(14, 2) not null default 0.00,
  add column if not exists hsn_sac text not null default '998599',
  add column if not exists asset_id uuid references public.assets (id);

create or replace view public.invoice_lines as
select * from public.invoice_items;

-- ---------------------------------------------------------------------------
-- 3. Payment allocations & deferred harvest promises
-- ---------------------------------------------------------------------------

create table if not exists public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  payment_id uuid not null references public.payments (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  amount_inr numeric(14, 2) not null check (amount_inr > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.deferred_payment_promises (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  promised_amount_inr numeric(14, 2) not null check (promised_amount_inr > 0),
  promise_date date not null,
  crop_note text,
  status text not null default 'open' check (status in ('open', 'kept', 'overdue', 'defaulted')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Operator time entries & payouts
-- ---------------------------------------------------------------------------

create table if not exists public.operator_time_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  operator_id uuid not null references public.operators (id) on delete cascade,
  work_order_id uuid references public.work_orders (id),
  hours numeric(8, 2) not null check (hours > 0),
  rate_inr numeric(14, 2) not null check (rate_inr >= 0),
  total_inr numeric(14, 2) not null check (total_inr >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid')),
  worked_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.operator_payouts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  operator_id uuid not null references public.operators (id) on delete cascade,
  batch_ref text not null,
  amount_inr numeric(14, 2) not null check (amount_inr > 0),
  method public.payment_method not null default 'upi',
  paid_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Equipment loan installments
-- ---------------------------------------------------------------------------

create table if not exists public.loan_installments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  equipment_loan_id uuid not null references public.equipment_loans (id) on delete cascade,
  installment_no integer not null,
  due_date date not null,
  amount_inr numeric(14, 2) not null check (amount_inr > 0),
  status text not null default 'due' check (status in ('due', 'paid', 'overdue')),
  paid_at timestamptz
);

create or replace view public.expenses as
select * from public.operational_expenses;

-- ---------------------------------------------------------------------------
-- 6. Transactional payment allocation RPC
-- ---------------------------------------------------------------------------

create or replace function public.apply_payment_allocation(
  p_payment_id uuid,
  p_invoice_id uuid,
  p_amount_inr numeric(14, 2)
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_invoice public.invoices%rowtype;
  v_allocated numeric(14, 2);
  v_new_paid numeric(14, 2);
  v_new_status public.invoice_status;
begin
  if p_amount_inr <= 0 then
    raise exception 'INVALID_AMOUNT';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then raise exception 'PAYMENT_NOT_FOUND'; end if;

  select * into v_invoice from public.invoices where id = p_invoice_id for update;
  if not found then raise exception 'INVOICE_NOT_FOUND'; end if;

  select coalesce(sum(amount_inr), 0) into v_allocated
  from public.payment_allocations
  where payment_id = p_payment_id;

  if v_allocated + p_amount_inr > v_payment.amount_inr then
    raise exception 'ALLOCATION_EXCEEDS_PAYMENT';
  end if;

  insert into public.payment_allocations (organization_id, payment_id, invoice_id, amount_inr)
  values (v_invoice.organization_id, p_payment_id, p_invoice_id, p_amount_inr);

  v_new_paid := v_invoice.paid_inr + p_amount_inr;
  if v_new_paid >= v_invoice.total_inr then
    v_new_status := 'paid';
  else
    v_new_status := 'partially_paid';
  end if;

  update public.invoices
  set paid_inr = v_new_paid,
      status = v_new_status
  where id = p_invoice_id;

  return jsonb_build_object(
    'invoice_id', p_invoice_id,
    'paid_inr', v_new_paid,
    'status', v_new_status
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Reporting feeds for Phase 06 Control Tower
-- ---------------------------------------------------------------------------

create or replace view public.v_revenue_by_machine as
select
  ii.organization_id,
  ii.asset_id,
  coalesce(a.name, 'Unassigned') as machine_name,
  sum(ii.line_total_inr) as revenue_inr
from public.invoice_items ii
join public.invoices i on i.id = ii.invoice_id
left join public.assets a on a.id = ii.asset_id
where i.status in ('issued', 'partially_paid', 'paid')
group by ii.organization_id, ii.asset_id, a.name;

create or replace view public.v_receivables_by_village as
select
  i.organization_id,
  c.village_id,
  coalesce(v.name, 'Unknown') as village_name,
  sum(greatest(i.total_inr - i.paid_inr, 0)) as outstanding_inr
from public.invoices i
join public.customers c on c.id = i.customer_id
left join public.villages v on v.id = c.village_id
where i.status in ('issued', 'partially_paid')
group by i.organization_id, c.village_id, v.name;

create or replace view public.v_machine_cost_components as
select
  a.organization_id,
  a.id as asset_id,
  a.name as machine_name,
  coalesce((select sum(ft.cost_inr) from public.fuel_transactions ft where ft.asset_id = a.id), 0) as fuel_cost_inr,
  coalesce((select sum(mr.cost_inr) from public.maintenance_records mr where mr.asset_id = a.id), 0) as maintenance_cost_inr,
  coalesce((select sum(oe.amount_inr) from public.operational_expenses oe where oe.asset_id = a.id), 0) as other_expense_inr
from public.assets a
where a.kind in ('tractor', 'harvester');

-- ---------------------------------------------------------------------------
-- 8. Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.rate_cards enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.deferred_payment_promises enable row level security;
alter table public.operator_time_entries enable row level security;
alter table public.operator_payouts enable row level security;
alter table public.loan_installments enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.equipment_loans enable row level security;
alter table public.subsidy_claims enable row level security;
alter table public.operational_expenses enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'rate_cards',
    'payment_allocations',
    'deferred_payment_promises',
    'operator_time_entries',
    'operator_payouts',
    'loan_installments',
    'payments',
    'refunds',
    'equipment_loans',
    'subsidy_claims',
    'operational_expenses'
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
