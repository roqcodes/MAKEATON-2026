# AgriGrid — Domain Workflows

End-to-end flows for Dharti Agri Rentals scenario. Each flow references entities in `DATABASE_SCHEMA.md` and phases in `docs/prompts/`.

## 1. Missed call → enquiry → booking

1. **Missed call** arrives (future telephony) or clerk logs manually on `/enquiries`.
2. System creates `enquiries` with `channel = missed_call`, phone number; matches existing `customers` or creates lead.
3. Coordinator calls back, records `communication_records`.
4. **Convert** to `service_requests` with service type, field, estimated bigha → acres displayed using org factor (Indore MP default **0.625** acres per bigha unless overridden per field).
5. **Booking** created; optional **Hindi confirmation** template:

   > आपकी बुकिंग पुष्टि हो गई है। सेवा: {service}। तारीख: {date}। खेत: {field}। धारती एग्री रेंटल्स।

6. Log outbound in `booking_confirmations` + `communication_records` (manual send acceptable in Phase 01–02).

**States:** enquiry → quoted → confirmed.

## 2. Fair queue for high-demand seed drill

1. Multiple farmers book seed drill for same Kharif window.
2. On `enqueueBooking`, assign `queue_position` by **FIFO** among `confirmed` bookings, with tie-breaker: earlier confirmation timestamp.
3. **Group pricing agreement:** farmers in `farmer_groups` with active `group_pricing_agreements` keep queue position but invoice uses discounted rate (Phase 01 + 05).
4. Dispatcher sees transparent queue on `/bookings` and `/schedule`; no hidden reordering without audit entry.

## 3. Schedule with travel time & conflicts

1. Dispatcher selects booking, `/schedule` proposes slots.
2. System adds **travel buffer** from yard or previous village (`villages.travel_minutes_from_yard` + `DEFAULT_INTER_JOB_BUFFER_MINUTES = 15` turnaround buffer for cross-village hops in Phase 02).
3. **Allocate** tractor + seed drill + operator via `resource_reservations`.
4. If overlap detected → `SCHEDULE_CONFLICT`; user must pick another slot or machine.
5. **Operator double-booking** blocked same as machines.

## 4. Rain reschedule

1. Weather alert or manual bulk action on `/schedule`.
2. `rescheduleForRain` moves affected bookings/work orders to new window.
3. Release old reservations; create new; status → `scheduled` with `work_order_events` note `rain_delay`.
4. Regenerate Hindi reschedule SMS template log (optional).

## 5. Field execution & disputed acreage

1. Booking → **work order** on dispatch day.
2. Operator records **meter reading** start/end (`meter_readings`).
3. **Job measurement:** billed acres vs field `area_acres`; farmer claims less/more → `disputed` flag, `idle_minutes` for waiting.
4. Resolution path: dispatcher adjusts acres with reason; status may be `disputed` until resolved.
5. **Diesel:** `fuel_transactions` linked to machine + work_order.
6. **Farmer confirmation** required before invoice: name/OTP/signature captured in `farmer_confirmations`.

## 6. Combine harvest → straw reaper follow-up

1. Combine work order **completed**.
2. System suggests `straw_reaper_followups` booking (linked field, pending farmer approval).
3. Coordinator confirms second booking; enters queue if needed.

## 7. Tool rental: checkout, condition, overdue, deposit

1. Customer rents sprayer on `/fleet/tool-rentals`.
2. **Checkout:** condition noted, **deposit** recorded (`deposits`).
3. Due date passed → status `overdue`; notification to office.
4. **Return:** `tool_condition_reports`; if damage → `deposit_deductions`; remainder **refund** or applied to invoice.

## 8. Maintenance & breakdown

1. **Engine hours** from meter readings accumulate on machine.
2. When hours exceed `maintenance_schedules` interval → maintenance due on `/fleet/maintenance`.
3. **Breakdown** during job: `breakdown_incidents`; notify mechanic role (in-app notification); work order paused.

## 9. Spare parts

1. Mechanic consumes parts on maintenance → `inventory_movements`.
2. Low stock alert on spare parts page (threshold per SKU).

## 10. Billing, GST, deferred harvest payment

1. After confirmation, **issue invoice** with lines from rate card (hourly / per-acre / daily).
2. **GST:** farm hire **0%** for Dharti scenario; store rate snapshot on lines.
3. **Consolidated farmer bill:** multiple work orders on one invoice / statement view per season.
4. Farmer pays **partial cash/UPI** → `payment_allocations`.
5. **Deferred balance** until harvest: `deferred_payment_promises` with expected date; shows in village receivables aging.

## 11. Operator compensation

1. `operator_time_entries` from work orders (hours).
2. Periodic `operator_payouts` on `/finance/operators`.

## 12. Machine profitability & village receivables

1. **Machine P&L:** revenue from invoice lines allocated by machine − fuel − maintenance − EMI slice.
2. **Village receivables:** aggregate unpaid by `villages` for control tower.

## 13. EMI & subsidy

1. `equipment_loans` per financed combine/tractor; installments due dates.
2. `subsidy_claims` tracked separately from farmer invoices (government programs).

## State transition summary

### Booking

```text
enquiry → quoted → confirmed → queued → scheduled → in_service → completed
                                    └→ cancelled / no_show
```

### Work order

```text
draft → scheduled → in_progress → completed
              └→ cancelled
in_progress → disputed (acreage) → completed
```

### Tool rental

```text
reserved → checked_out → returned
                      └→ overdue → returned
```

### Invoice

```text
draft → issued → partially_paid → paid
              └→ written_off (exception)
```

## Audit & notifications

Every transition on booking, work order, invoice writes `audit_events`. Critical events also insert `notifications` for relevant roles.

## Exclusions in Phases 01–07

- Auto WhatsApp send
- AI re-optimization of schedule
- Digital twin simulation

See `REQUIREMENTS_MATRIX.md` for requirement IDs.