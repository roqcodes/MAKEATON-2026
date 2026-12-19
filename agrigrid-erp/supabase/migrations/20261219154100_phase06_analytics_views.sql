-- Phase 06: Control Tower & Analytics (read-only reporting views)
-- Builds on Phase 05 views (v_revenue_by_machine, v_receivables_by_village, v_machine_cost_components).

-- ---------------------------------------------------------------------------
-- 1. Machine profitability (revenue - fuel - maintenance - other - EMI slice)
-- ---------------------------------------------------------------------------

create or replace view public.v_machine_profitability as
select
  mc.organization_id,
  mc.asset_id,
  mc.machine_name,
  coalesce(r.revenue_inr, 0) as revenue_inr,
  mc.fuel_cost_inr,
  mc.maintenance_cost_inr,
  mc.other_expense_inr,
  coalesce((
    select sum(el.emi_inr)
    from public.equipment_loans el
    where el.asset_id = mc.asset_id
  ), 0) as emi_slice_inr,
  coalesce(r.revenue_inr, 0)
    - mc.fuel_cost_inr
    - mc.maintenance_cost_inr
    - mc.other_expense_inr
    - coalesce((
      select sum(el.emi_inr)
      from public.equipment_loans el
      where el.asset_id = mc.asset_id
    ), 0) as net_margin_inr
from public.v_machine_cost_components mc
left join public.v_revenue_by_machine r
  on r.organization_id = mc.organization_id
 and r.asset_id = mc.asset_id;

-- ---------------------------------------------------------------------------
-- 2. Village receivables with aging buckets
-- ---------------------------------------------------------------------------

create or replace view public.v_village_receivables as
select
  i.organization_id,
  c.village_id,
  coalesce(v.name, 'Unknown') as village_name,
  sum(case when i.due_date >= current_date then greatest(i.total_inr - i.paid_inr, 0) else 0 end) as current_inr,
  sum(case when i.due_date < current_date and i.due_date >= current_date - interval '30 days' then greatest(i.total_inr - i.paid_inr, 0) else 0 end) as overdue_30_inr,
  sum(case when i.due_date < current_date - interval '30 days' then greatest(i.total_inr - i.paid_inr, 0) else 0 end) as overdue_60_plus_inr,
  coalesce((
    select sum(dpp.promised_amount_inr)
    from public.deferred_payment_promises dpp
    join public.customers dc on dc.id = dpp.customer_id
    where dpp.organization_id = i.organization_id
      and dc.village_id = c.village_id
      and dpp.status = 'open'
  ), 0) as harvest_deferred_inr,
  sum(greatest(i.total_inr - i.paid_inr, 0)) as total_outstanding_inr
from public.invoices i
join public.customers c on c.id = i.customer_id
left join public.villages v on v.id = c.village_id
where i.status in ('issued', 'partially_paid')
group by i.organization_id, c.village_id, v.name;

-- ---------------------------------------------------------------------------
-- 3. Fleet utilization snapshot by category
-- ---------------------------------------------------------------------------

create or replace view public.v_fleet_utilization as
select
  organization_id,
  coalesce(category, kind::text) as category,
  count(*) as total_units,
  count(*) filter (where status in ('allocated', 'in_service')) as active_units,
  count(*) filter (where status in ('maintenance', 'breakdown')) as down_units,
  case
    when count(*) = 0 then 0
    else round((count(*) filter (where status in ('allocated', 'in_service'))::numeric / count(*)::numeric) * 100, 1)
  end as utilization_pct
from public.assets
where kind in ('tractor', 'harvester', 'implement')
group by organization_id, coalesce(category, kind::text);

-- ---------------------------------------------------------------------------
-- 4. Queue depth by service & season
-- ---------------------------------------------------------------------------

create or replace view public.v_queue_depth as
select
  b.organization_id,
  b.season,
  sci.code as service_code,
  sci.name as service_name,
  count(*) as queued_count
from public.bookings b
join public.service_catalog_items sci on sci.id = b.service_catalog_item_id
where b.status = 'queued'
group by b.organization_id, b.season, sci.code, sci.name;
