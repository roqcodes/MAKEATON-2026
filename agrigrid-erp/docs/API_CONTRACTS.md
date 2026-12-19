# AgriGrid — API & Service Contracts

Contracts between ERP web app, Server Actions, Route Handlers, Postgres RPC, and the future **Expo operator** client.

## Principles

- JSON over HTTPS; UTF-8 (Hindi text in message fields).
- Authenticate with Supabase JWT (`Authorization: Bearer`) on `/api/*`.
- Idempotency: mobile sends `Idempotency-Key` header on POST that creates operational records.
- Version field on syncable entities: `row_version` or `updated_at` for optimistic concurrency.
- **Server wins** on scheduling conflicts and payment allocation.

## Server Actions (web ERP)

Prefer typed Server Actions in `src/features/<domain>/actions.ts` for form mutations.

| Action | Input (summary) | Effect |
|--------|-----------------|--------|
| `createEnquiry` | channel, phone, notes | Insert enquiry + optional customer match |
| `convertEnquiryToBooking` | enquiryId, serviceId, fieldId | Booking draft |
| `confirmBooking` | bookingId, sendHindiTemplate | Status → confirmed; log communication |
| `enqueueBooking` | bookingId | Assign `queue_position` fairly |
| `allocateSchedule` | bookingId, machineIds, operatorId, window | Reservations + status scheduled |
| `rescheduleForRain` | bookingIds[], newWindow | Release/reserve slots |
| `startWorkOrder` | workOrderId, meterReading | in_progress |
| `recordJobMeasurement` | acres, disputed, idleMinutes | Updates billing basis |
| `recordFarmerConfirmation` | method, evidence | Gates invoice generation |
| `checkoutTool` | toolId, customerId, deposit | tool_rental row |
| `returnTool` | rentalId, conditionCode | Deposit settlement trigger |
| `issueInvoice` | workOrderIds[] | GST lines per org rules |
| `recordPayment` | amount, method, allocations[] | Updates receivables |
| `recordDeferredPromise` | invoiceId, harvestDate | Receivable schedule |

All actions: validate Zod, check `organization_id` membership, return `{ ok, error?, data? }`.

## REST Route Handlers (`src/app/api/`)

### Mobile operator (Phase 07)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/mobile/v1/jobs` | Assigned work orders for operator (date range) |
| GET | `/api/mobile/v1/jobs/[id]` | Detail + field + customer phone |
| POST | `/api/mobile/v1/jobs/[id]/events` | Progress events (idempotent) |
| POST | `/api/mobile/v1/jobs/[id]/meter-readings` | Start/end hours |
| POST | `/api/mobile/v1/jobs/[id]/fuel` | Diesel entry |
| POST | `/api/mobile/v1/jobs/[id]/complete` | Completion + farmer confirmation payload |
| POST | `/api/mobile/v1/sync/batch` | Offline queue upload; returns per-item ack/conflict |

**Completion payload example:**

```json
{
  "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000",
  "completedAt": "2026-06-15T14:30:00+05:30",
  "acresCompleted": 4.5,
  "disputedAcres": false,
  "idleMinutes": 20,
  "meterReadingEnd": 12450.5,
  "fuelLiters": 18,
  "farmerConfirmation": {
    "farmerName": "राम सिंह",
    "method": "otp",
    "otpVerified": true
  },
  "evidence": [{ "storagePath": "org/.../photo1.jpg" }]
}
```

### Integrations (stubs Phase 07)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/integrations/missed-call` | Telephony webhook → enquiry |
| POST | `/api/integrations/whatsapp` | Inbound message stub |

Validate shared secret header; no service role in webhook handler—insert via restricted RPC.

## Postgres RPC (optional, high integrity)

| Function | Purpose |
|----------|---------|
| `allocate_booking_resources(p_booking_id, p_machine_id, p_implement_id, p_operator_id, p_starts_at, p_ends_at, p_travel_buffer_minutes)` | Transactional reservation + compatibility guard + travel buffer + conflict check (`20261219143000_phase02_orchestration.sql`) |
| `advance_booking_status(...)` | Validated transition + audit |
| `apply_payment_allocation(...)` | Locked invoice rows |

## Realtime channels (optional)

- `bookings:org:{id}` — dispatch board updates
- `breakdowns:org:{id}` — mechanic alerts

Not a substitute for offline sync.

## Error model

```json
{
  "error": {
    "code": "SCHEDULE_CONFLICT",
    "message": "Tractor T-04 already reserved 09:00–13:00",
    "details": { "conflictingBookingId": "..." }
  }
}
```

Codes: `VALIDATION`, `FORBIDDEN`, `NOT_FOUND`, `SCHEDULE_CONFLICT`, `INVALID_TRANSITION`, `CONFLICT`.

## GST / pricing in API responses

Invoice DTO includes:

```json
{
  "taxTreatment": "farm_hire_zero_rated",
  "lines": [{ "taxRate": 0, "hsnSac": "998599" }]
}
```

Configurable per `organization_settings`—not hardcoded globally in clients.

## Planned Intelligence Endpoints (Phase 08 — Deferred)

> **Not implemented.** Documented as future contracts only; `/intelligence` remains disabled in navigation until Phases 01–07 are accepted.

| Method | Path | Behavior |
|--------|------|----------|
| POST | `/api/intelligence/intake` | Webhook from voice/STT pipeline; parses Hindi/English text into draft enquiry/service request (never skips human confirm). |
| POST | `/api/intelligence/suggest-schedule` | Returns candidate slot/machine suggestions respecting fair queue, compatibility, and travel buffer (**read-only, no auto-commit**). |
| POST | `/api/intelligence/accept-suggestion` | Dispatcher approves a suggestion → invokes Phase 02 `allocate_booking_resources` RPC with `audit_events.actor_type = 'agent'` + approving user ID. |

## Sync conflict policy (mobile)

| Domain | Policy |
|--------|--------|
| Job progress events | Append-only; duplicates deduped by idempotency key |
| Meter/fuel | Last-write-wins per field if same key; else manual review flag |
| Completion | Server rejects if work order already completed |
| Bookings/schedule | **Not** created offline |

Document changes here in Phase 07 when routes ship. Update `AGENTS.md` if auth scopes change.