# Phase 09 — Digital Twin (DEFERRED)

> **Do not implement before Phase 08 boundaries are stable.** Simulation must not mutate live schedules without explicit approval.

## Phase objective (future)

Provide a **digital twin** of the rental operation—a queryable model of machines, operators, fields, bookings, work orders, maintenance state, and financial consequences—for scenario simulation, training, and what-if analysis (e.g., adding a 9th tractor, delayed monsoon, fuel price shock).

## Business context

Owners ask “what if we buy another combine?” or “lose a week to rain?” without risking real farmer commitments. Twin runs are **isolated** from production data.

## Dependencies

- Phases 01–07 transactional completeness
- `operational_events` history (6+ months ideal; hackathon uses seed snapshots)
- Optional PostGIS for spatial visualization

## Domain boundaries

**In scope (future):** `/digital-twin` (nav currently planned/disabled), simulation engine, compare-to-actual UI.

**Out of scope:** Real-time IoT telematics (unless integrated later); claiming twin equals live GPS.

## Architecture plan

```text
Live DB (authoritative)
       │ snapshot export (read-only)
       v
simulation_runs / simulation_snapshots
       │
       v
Simulation kernel (discrete-event: jobs, travel, weather shocks)
       │
       v
Results (KPI delta vs baseline) — no write-back
```

Tables (proposed):

- `simulation_runs` — id, org, created_by, parameters JSON, status
- `simulation_snapshots` — frozen entities copy or JSON blob
- `simulation_results` — metrics time series

**Write-back policy:** Any “apply to schedule” button creates **new draft bookings** in live DB only after dispatcher confirms—never silent merge.

## Planned UI

- Baseline selector (current season)
- Levers: fleet count, rain days, fuel cost, operator count
- Outputs: utilization, queue wait P95, revenue, receivables risk
- Side-by-side **actual vs simulated** charts

## API & services (planned)

- `POST /api/twin/runs` — start simulation async
- `GET /api/twin/runs/:id` — poll results
- `DELETE /api/twin/runs/:id` — purge snapshot data

## Security

- Twin data may contain PII snapshots—same org RLS; no cross-tenant export
- Sandbox compute limits per org

## Edge cases

- Stale snapshot vs live changes → show snapshot timestamp
- Simulation overfits seed data → confidence disclaimer in UI

## Acceptance criteria (when implemented)

1. Completed run does not alter `bookings` or `resource_reservations` without explicit apply flow.
2. UI labeled “Simulation” distinct from control tower live metrics.
3. Matrix R64 Done.

## Tests (future)

Invariant: simulation module has no imports to live mutation services except approved apply adapter.

## Exclusions

- Marketing “digital twin” without engine
- Autonomous fleet control

## Definition of done (future)

Route enabled; documentation and matrix updated; demo scenario “add 1 tractor” reproducible.

## Documentation updates

`ARCHITECTURE.md` twin isolation ADR; `PRODUCT_SCOPE.md` deferred → shipped note.