# Phase 06 — Control Tower & Analytics

## Agent instructions

Read-only aggregation preferred (views/materialized views). Do not duplicate finance business logic—query from Phase 05 tables.

---

## Phase objective

Implement **Domain F — Business intelligence and control tower**: operations overview enhancements (optional), `/control-tower` management dashboard, `/analytics` operational reports—utilization, bottlenecks, **machine profitability**, **village receivables**, seasonal KPIs for Kharif/Rabi.

---

## Business context

Owner needs morning snapshot: queue depth, active jobs, breakdowns, cash to collect per **village**, which **machines** earn vs cost (fuel, maintenance, EMI). Built from real transactional data, not static seed—seed fallback only in demo mode.

---

## Dependencies

- Phases 02–05 producing data
- Phase 00 `/overview` — extend or differentiate (overview = daily ops pulse; control tower = management)

---

## Domain boundaries

**In scope:** `/control-tower`, `/analytics`, `src/features/analytics`.

**Out of scope:** Phase 08 AI, Phase 09 twin, fake predictions.

---

## Required functionality

### Control tower (`/control-tower`)

- KPI row: active bookings, queue length by service, fleet utilization %, overdue receivables, open breakdowns.
- Charts: bookings/week, revenue/week (issued invoices), fuel spend/week.
- Tables: top villages by outstanding; machines under maintenance due.
- Season selector (Kharif 2026 default).

### Analytics (`/analytics`)

- **Machine profitability:** revenue allocated − fuel − maintenance − EMI slice (configurable formula documented).
- **Village receivables:** aging buckets (current, 30, 60, harvest-deferred).
- Utilization by machine category.
- Operator hours summary (read-only link to finance).

### Overview (`/overview`) optional refresh

- Wire to live queries when not in demo mode; badge data source.

---

## Database entities

Mostly views: `v_machine_profitability`, `v_village_receivables`, `v_fleet_utilization`, `v_queue_depth`. Optionally materialized with refresh job.

---

## Business rules

- Revenue recognition at invoice issued date (cash accounting note in UI footer).
- Deferred promises appear in aging bucket per promise date.
- Utilization = reserved hours / available hours in range.

---

## Routes & components

`ChartCard`, `SeasonSelect`, `VillageReceivablesTable`, `MachinePnlTable`, `QueueDepthWidget`, `BreakdownAlertList`.

---

## API & services

`getControlTowerMetrics(range, season)`, `getMachinePnl(range)`, `getVillageReceivables()`.

Server components fetch; cache with TanStack Query on client charts if interactive.

---

## Security

Financial summaries restricted to `owner`/`accounts`/`dispatcher` read as configured.

---

## Edge cases

- No data → guided empty linking to seed migration.
- Demo mode → label charts “Sample data”.
- Machine with no revenue but EMI → negative margin shown clearly.

---

## Acceptance criteria

1. Village receivables table matches finance seed totals.
2. Machine profitability shows at least one machine with fuel + revenue.
3. Queue depth matches bookings in queue status.
4. **R53–R56, R55** matrix Done.

---

## Tests

Snapshot test on view SQL or metric function with fixture DB.

---

## Exclusions

- Predictive forecast
- PDF export (nice-to-have)

---

## Definition of done

Control tower + analytics live; overview data source documented.

---

## Documentation updates

`ARCHITECTURE.md` views section; PROGRESS; matrix.