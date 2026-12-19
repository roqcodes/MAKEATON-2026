-- HR: employees, onboarding, payroll (people replaces basic user list)

create type public.employment_status as enum (
  'invited',
  'onboarding',
  'active',
  'on_leave',
  'exited'
);

create type public.pay_component_kind as enum ('allowance', 'deduction');

create type public.payroll_adjustment_kind as enum ('bonus', 'deduction');

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  organization_member_id uuid references public.organization_members (id) on delete set null,
  operator_id uuid references public.operators (id) on delete set null,
  employee_code text not null,
  full_name text not null,
  email text,
  phone text,
  role public.org_role not null default 'viewer',
  employment_status public.employment_status not null default 'onboarding',
  joining_date date not null default current_date,
  avatar_storage_path text,
  avatar_data_url text,
  base_salary_inr numeric(14, 2) not null default 0 check (base_salary_inr >= 0),
  overtime_rate_inr numeric(14, 2) not null default 0 check (overtime_rate_inr >= 0),
  bank_account_last4 text,
  upi_id text,
  emergency_contact_name text,
  emergency_contact_phone text,
  role_details jsonb not null default '{}'::jsonb,
  onboarding_checklist jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, employee_code)
);

create index employees_org_status_idx on public.employees (organization_id, employment_status);

create table public.employee_pay_components (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  kind public.pay_component_kind not null default 'allowance',
  code text not null,
  label text not null,
  amount_inr numeric(14, 2) not null check (amount_inr >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index employee_pay_components_employee_idx on public.employee_pay_components (employee_id);

create table public.employee_attendance (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  work_date date not null,
  hours numeric(8, 2) not null default 8 check (hours >= 0),
  is_unpaid_leave boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  unique (employee_id, work_date)
);

create index employee_attendance_employee_date_idx on public.employee_attendance (employee_id, work_date);

create table public.payroll_adjustments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  payroll_year integer not null check (payroll_year >= 2000),
  payroll_month integer not null check (payroll_month between 1 and 12),
  kind public.payroll_adjustment_kind not null,
  label text not null,
  amount_inr numeric(14, 2) not null check (amount_inr > 0),
  created_at timestamptz not null default now()
);

create index payroll_adjustments_period_idx
  on public.payroll_adjustments (organization_id, payroll_year, payroll_month);

create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  payroll_year integer not null check (payroll_year >= 2000),
  payroll_month integer not null check (payroll_month between 1 and 12),
  status text not null default 'draft' check (status in ('draft', 'paid')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, payroll_year, payroll_month)
);

create table public.payroll_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  payroll_run_id uuid not null references public.payroll_runs (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  breakdown jsonb not null,
  net_salary_inr numeric(14, 2) not null check (net_salary_inr >= 0),
  time_entry_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (payroll_run_id, employee_id)
);

-- Link operator time entries to payroll closure (optional FK added after table exists)
alter table public.operator_time_entries
  add column if not exists payroll_line_id uuid references public.payroll_lines (id) on delete set null;

create index operator_time_entries_worked_on_idx
  on public.operator_time_entries (operator_id, worked_on);

create trigger trg_employees_updated before update on public.employees
for each row execute function public.set_updated_at();

-- Storage: employee avatars (org-scoped paths: {org_id}/{employee_id}/avatar.ext)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'employee-avatars',
  'employee-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create or replace function public.user_hr_admin_roles()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.user_id = (select auth.uid())
      and m.is_active
      and m.role in ('owner', 'manager', 'accounts')
  );
$$;

alter table public.employees enable row level security;
alter table public.employee_pay_components enable row level security;
alter table public.employee_attendance enable row level security;
alter table public.payroll_adjustments enable row level security;
alter table public.payroll_runs enable row level security;
alter table public.payroll_lines enable row level security;

create or replace function public.user_id_matches_employee_member(p_member_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select p_member_id is not null and exists (
    select 1 from public.organization_members om
    where om.id = p_member_id and om.user_id = (select auth.uid())
  );
$$;

create policy employees_hr_write on public.employees
for insert to authenticated
with check (organization_id in (select public.user_org_ids()) and public.user_hr_admin_roles());

create policy employees_hr_update on public.employees
for update to authenticated
using (organization_id in (select public.user_org_ids()) and public.user_hr_admin_roles())
with check (organization_id in (select public.user_org_ids()) and public.user_hr_admin_roles());

create policy employees_select on public.employees
for select to authenticated
using (
  organization_id in (select public.user_org_ids())
  and (
    public.user_hr_admin_roles()
    or public.user_id_matches_employee_member(organization_member_id)
  )
);

do $$
declare
  t text;
begin
  foreach t in array array[
    'employee_pay_components',
    'employee_attendance',
    'payroll_adjustments',
    'payroll_runs',
    'payroll_lines'
  ]
  loop
  execute format(
    'create policy org_hr_admin_%I on public.%I for all to authenticated using (organization_id in (select public.user_org_ids()) and public.user_hr_admin_roles()) with check (organization_id in (select public.user_org_ids()) and public.user_hr_admin_roles())',
    t, t
  );
  end loop;
end $$;

create policy employee_avatars_select on storage.objects for select to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy employee_avatars_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'employee-avatars'
  and public.user_hr_admin_roles()
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy employee_avatars_update on storage.objects for update to authenticated
using (
  bucket_id = 'employee-avatars'
  and public.user_hr_admin_roles()
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);