# Phase 03 — Field Operations

## Agent instructions

Requires Phase 02 scheduled bookings and Phase 04 fleet IDs. Mobile API contracts in `API_CONTRACTS.md` must stay compatible.

---

## Phase objective

Implement **Domain C — Field operations**: work orders, active jobs board, **meter readings**, **job measurements** (including **disputed acreage** and idle time), **diesel** capture, **farmer confirmation**, evidence, completion handoff to billing, **straw reaper follow-up** suggestions.

---

## Business context

Operators execute rotavation, drilling, combine harvest. Billing depends on **actual acres**, hour meter readings, and farmer trust. Disputes happen when field size differs. **Diesel** must trace to machine P&L. After combine, **straw reaper** is upsold as follow-up booking.

---

## Dependencies

| Item | Source |
|------|--------|
| Scheduled bookings + reservations | Phase 02 |
| Machines, fuel tables | Phase 04 |
| Storage bucket for evidence | Supabase setup Phase 07 |

---

## Domain boundaries

**In scope:** `/work-orders`, `/active-jobs`, `src/features/operations`.

**Out of scope:** invoice generation (05), full Expo app (07 API only).

---

## Required functionality

### Work orders (`/work-orders`)

- List/filter by status, date, operator, village.
- Create from scheduled booking (auto or manual).
- Detail: timeline `work_order_events`, linked booking/field/customer.
- Actions: start, pause (rain/breakdown), resume, complete.
- **Meter readings** at start/end.
- **Job measurements**: acres completed, `disputed` toggle, `idle_minutes`, notes.
- **Fuel** entry (liters, optional rate).
- **Farmer confirmation** capture (name, method otp/manual).
- Upload evidence metadata → Storage paths.

### Active jobs (`/active-jobs`)

- Real-time-ish board of `in_progress` jobs (Realtime optional).
- Quick actions: call farmer phone link, log fuel, mark pause.

### Straw reaper follow-up

- On combine WO complete → create `straw_reaper_followups` + CTA to spawn booking (Phase 02 action).

---

## Database entities

`work_orders`, `work_order_events`, `meter_readings`, `job_measurements`, `farmer_confirmations`, `job_evidence`, `fuel_transactions`, `straw_reaper_followups`.

---

## Business rules & state transitions

```text
draft → scheduled → in_progress → completed | cancelled
in_progress + disputed acreage → resolve → completed
```

| Rule | Detail |
|------|--------|
| Start job | Requires meter reading start |
| Complete | Requires farmer confirmation + meter end |
| Disputed | Blocks auto-invoice flag |
| Diesel | Must reference machine_id + work_order_id |
| Idle time | Stored for potential billing adjustment (dispatcher review) |
| Follow-up | One open follow-up per harvest WO |

---

## Routes & components

`WorkOrderTable`, `WorkOrderDetail` (timeline), `MeterReadingForm`, `AcresDisputePanel`, `FarmerConfirmDialog`, `FuelQuickAdd`, `ActiveJobBoard`.

---

## API & services

Server Actions + Phase 07 mobile routes mirroring:

- `startWorkOrder`, `pauseWorkOrder`, `completeWorkOrder`
- `recordMeterReading`, `recordJobMeasurement`, `resolveDispute`
- `recordFuel`, `recordFarmerConfirmation`
- `createStrawReaperFollowUp`

Idempotency keys on complete for mobile.

---

## States

Empty “no active jobs” for off-season; dispute banner on WO detail; completion success → link to “Create invoice” (disabled until Phase 05).

---

## Security

Operators see only assigned WOs (role `operator` future); dispatch sees all.

---

## Edge cases

- Complete with zero acres → validation error.
- Breakdown mid-job → pause reason `breakdown` links to Phase 04 incident.
- Farmer refuses confirmation → WO stays in_progress with flag.
- Multiple fuel entries same day → sum on cost reports.

---

## Acceptance criteria

1. Full WO lifecycle on seed booking with meter start/end.
2. Disputed acreage flow visible and blocks billing flag.
3. Diesel row appears on machine/job.
4. Combine completion offers straw reaper follow-up.
5. **R21–R30, R26–R27** in matrix.

---

## Required tests

- State machine invalid transition rejected.
- Mobile completion payload schema validation (Zod).

---

## Exclusions

- Offline SQLite sync engine
- GPS acre measurement

---

## Definition of done

Work orders + active jobs functional; integration with schedule handoff; PROGRESS updated.

---

## Documentation updates

`API_CONTRACTS.md` mobile job endpoints; `DOMAIN_WORKFLOWS.md` §5–6.