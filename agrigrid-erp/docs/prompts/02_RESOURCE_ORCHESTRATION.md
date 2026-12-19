# Phase 02 — Resource Orchestration

## Agent instructions

Inspect repository; depend on Phase 01 entities. Scheduling mutations **must** be server-transactional. Read `DOMAIN_WORKFLOWS.md` §2–4.

---

## Phase objective

Implement **Domain B — Resource orchestration**: bookings from service requests, **fair queues**, **Hindi confirmations** on confirm, rate quotes with **group pricing**, **travel-aware** scheduling, **conflict-free** machine/operator reservations, operator roster, and **rain reschedule**—without AI optimization.

---

## Business context

Kharif peak: seed drill demand exceeds supply. Farmers expect **transparent queue position**. Dispatch must allocate **tractor + implement + operator**, respect **travel time** between villages, avoid double-booking, and shift batches when **rain** delays work.

---

## Dependencies & prerequisites

| Item | Phase |
|------|-------|
| service_requests, customers, fields, catalogue | 01 |
| machines, implements, operators, reservations tables | 04 parallel or lead migration |
| `allocate_booking_resources` RPC (recommended) | Lead |

---

## Domain boundaries

**In scope:** `/bookings`, `/schedule`, `/operators` + `src/features/bookings`, `scheduling`.

**Out of scope:** work order execution (03), invoicing (05), AI reschedule (08).

---

## Required functionality

### Bookings (`/bookings`)

- Pipeline views: by status, by service, **queue** view for drill/combine.
- Create booking from service request; statuses per `bookingStatuses` in `status.ts`.
- **Quote** line using rate card + group agreement.
- **Confirm** → generate Hindi message, `booking_confirmations` row.
- **Enqueue** → assign `queue_position` FIFO among confirmed (same service + season).
- Reorder queue **only** with mandatory audit reason.

### Schedule & dispatch (`/schedule`)

- Calendar/day board: machines and operators as rows or filterable columns.
- **Allocate**: pick window → create `resource_reservations` with **travel buffer** (from village metadata + default inter-job buffer config).
- Conflict detection UI when overlap.
- **Rain reschedule** multi-select → pick new date range → transactional move.
- Link scheduled booking to create **work order draft** (handoff Phase 03).

### Operators (`/operators`)

- Roster CRUD; skills tags (combine-certified, etc.).
- Availability calendar (leave/unavailable).
- Assignment summary upcoming jobs.

---

## Database entities

`bookings`, `booking_status_history`, `booking_confirmations`, `price_quote_lines`, `resource_reservations`, `scheduling_conflicts`, `operators`, `operator_availability`, `machines`, `implements`, `machine_implement_compatibility`.

---

## Business rules & state transitions

```text
enquiry → quoted → confirmed → queued → scheduled → in_service → completed
```

| Rule | Detail |
|------|--------|
| Queue fairness | `queue_position` integer; lower served first; no secret skips |
| Group pricing | Snapshot rate on quote at confirm |
| Compatibility | Cannot attach incompatible implement to tractor reservation |
| Travel buffer | `ends_at` previous job + buffer ≤ `starts_at` next |
| Conflicts | DB exclusion or RPC rejects overlapping reservation |
| Rain | Release old `tstzrange`; preserve booking id; log event |
| Offline | Mobile cannot create reservations (server only) |

---

## Routes & components

- `/bookings` — Kanban or tabs + queue table with **position** column.
- `/schedule` — calendar component (day/week); drag optional but server validates.
- `/operators` — table + availability editor.

Components: `QueuePositionBadge`, `ScheduleBoard`, `ResourcePicker`, `ConflictAlert`, `RainRescheduleDialog`, `HindiConfirmationPreview`.

---

## API & services

- `confirmBooking`, `enqueueBooking`, `reorderQueue` (audit)
- `allocateSchedule`, `releaseReservations`, `rescheduleForRain`
- `checkCompatibility(machineId, implementId)`
- `suggestTravelBuffer(villageId, prevVillageId?)`

Use Postgres RPC for allocate when possible.

---

## States

Loading skeleton on calendar; empty queue celebration state; conflict modal; rain batch progress indicator.

---

## Security

Only `dispatcher`/`owner` confirms and allocates; audit all queue reorder.

---

## Edge cases

- Confirm without enqueue (direct schedule for low-demand service).
- Partial allocation (tractor yes, drill unavailable) → remain queued.
- Operator sick day → bulk reassign with conflict check.
- Booking spans two days (combine) → multi-day reservation record.

---

## Acceptance criteria

1. Three seed-drill bookings show FIFO queue positions.
2. Double-booking same tractor rejected.
3. Travel buffer visible between two village jobs.
4. Rain reschedule moves ≥2 bookings without orphan reservations.
5. Hindi confirmation logged on confirm.
6. **R11–R20, R09** updated in matrix.

---

## Required tests

- Unit: queue ordering comparator, buffer calculation.
- Integration: allocate conflict + successful allocate.
- RPC migration test if present.

---

## Exclusions

- Map-based routing (Phase 07+)
- External partner capacity
- Auto WhatsApp send

---

## Definition of done

Bookings + schedule + operators pages live; placeholders removed; seed demo includes queued drill booking.

---

## Documentation updates

`DOMAIN_WORKFLOWS.md` if buffer rules change; `API_CONTRACTS.md` for allocate RPC; `PROGRESS.md`.