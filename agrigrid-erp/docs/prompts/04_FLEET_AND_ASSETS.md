# Phase 04 — Fleet & Assets

## Agent instructions

Fleet data blocks Phase 02 scheduling—prioritize machine/operator migrations early. Align engine-hour logic with `meter_readings` from Phase 03.

---

## Phase objective

Implement **Domain D — Fleet and asset management**: machinery & implements, compatibility, small tools, **tool rentals** (checkout/return, **deposits**, **condition**, **overdue**), **engine-hour maintenance**, **breakdowns** with notifications, **spare parts** inventory.

---

## Business context

Dharti fleet: **8 tractors**, **5 seed drills**, **2 combines**, **2 straw reapers**, plus small tools (sprayers, pumps). Tools rented with **deposits**; returns late or damaged affect refunds. Maintenance follows **hour meter**, not just calendar. Breakdowns during Kharif need mechanic alerts.

---

## Dependencies

- Organizations migration
- Optional overlap with Phase 02 for machine list used in schedule picker

---

## Domain boundaries

**In scope:** `/fleet/machinery`, `/fleet/tools`, `/fleet/tool-rentals`, `/fleet/maintenance`, `/fleet/breakdowns`, `/fleet/spare-parts`.

**Out of scope:** deposit accounting settlement (Phase 05), payment refunds UI.

---

## Required functionality

### Machinery & implements (`/fleet/machinery`)

- Register machines (category, reg no, status available/maintenance/down).
- Implements list; **compatibility matrix** editor.
- Current hour meter snapshot (from latest reading).

### Small tools (`/fleet/tools`)

- SKU, qty total, qty available.

### Tool rentals (`/fleet/tool-rentals`)

- Checkout wizard: customer, tool, due date, **deposit amount**, condition out.
- Return: condition in, damage codes → trigger deduction workflow (Phase 05).
- **Overdue** job marks status + notification.

### Maintenance (`/fleet/maintenance`)

- Schedules per machine: every N engine hours.
- Due list when `current_hours - last_service_hours >= interval`.
- Complete maintenance WO; consume spare parts (optional link).

### Breakdowns (`/fleet/breakdowns`)

- Report incident: machine, optional work_order, severity.
- Notify mechanic role via `notifications`.
- Set machine status `down` until cleared.

### Spare parts (`/fleet/spare-parts`)

- Stock on hand; movements on use; low-stock threshold badge.

---

## Database entities

`machines`, `implements`, `machine_implement_compatibility`, `tools`, `tool_rentals`, `tool_condition_reports`, `maintenance_schedules`, `maintenance_work_orders`, `breakdown_incidents`, `spare_parts`, `inventory_movements`, `deposits` (header; finance completes).

---

## Business rules

| Area | Rule |
|------|------|
| Compatibility | Enforce in Phase 02 allocate + here on edit warnings |
| Tool availability | `qty_available` decremented on checkout |
| Overdue | `due_at < now()` and not returned → overdue |
| Engine hours | Maintenance due from cumulative meter readings |
| Breakdown | Machine unavailable for new reservations until resolved |
| Deposits | Held amount recorded; settlement Phase 05 |

---

## Routes & components

`FleetStatusCard`, `CompatibilityMatrix`, `ToolCheckoutWizard`, `ConditionReportForm`, `MaintenanceDueTable`, `BreakdownForm`, `PartsStockTable`.

---

## API & services

`registerMachine`, `updateHourMeterSnapshot`, `checkoutTool`, `returnTool`, `reportBreakdown`, `completeMaintenance`, `adjustPartsStock`.

---

## Security

Mechanic role can update maintenance/breakdowns; tool checkout by dispatcher.

---

## Edge cases

- Return tool damaged → deposit insufficient → balance on customer account (Phase 05).
- Maintenance due during active reservation → warning banner on schedule.
- Combine vs tractor implement mismatch blocked.

---

## Acceptance criteria

1. Seed fleet counts match business spec.
2. Tool checkout + overdue + return with condition.
3. Maintenance due when hours exceeded in seed.
4. Breakdown creates notification.
5. **R31–R42** matrix updated.

---

## Tests

Compatibility validator unit test; checkout reduces available qty.

---

## Exclusions

- Telematics GPS
- External rental fleet

---

## Definition of done

All six fleet routes functional; placeholders removed.

---

## Documentation updates

`DATABASE_SCHEMA.md`, `REQUIREMENTS_MATRIX.md`, `PROGRESS.md`.