# AgriGrid — Database Schema (high level)

**Authoritative DDL:** version-controlled SQL under `supabase/migrations/`. When migrations land, treat filenames and column definitions there as source of truth; keep this document synchronized.

**Conventions:**

- Primary keys: `uuid` (`gen_random_uuid()`)
- Timestamps: `timestamptz` (`created_at`, `updated_at`); display in org timezone `Asia/Kolkata` for Dharti
- Money: `numeric(12,2)` in INR
- Land area canonical: `numeric(10,4)` **acres**; optional `entered_bigha`, `bigha_factor` snapshot on field/job
- Tenant column: `organization_id uuid not null` on all business tables
- Soft delete where needed: `archived_at`

## Extensions

- `pgcrypto`, `uuid-ossp` (or built-in gen_random_uuid)
- `postgis` (optional Phase 07; village/field centroids)

## Entity groups

### 1. Organization & access

| Table | Purpose |
|-------|---------|
| `organizations` | Rental business tenant; slug, name, timezone, currency |
| `organization_settings` | `bigha_to_acre_factor`, `bigha_district_label`, tax profile, invoice prefix |
| `profiles` | User display; links to `auth.users` |
| `organization_members` | `user_id`, `organization_id`, `role` (owner, dispatcher, accounts, mechanic, read_only) |
| `employees` | HR person record; links to `organization_members` / `operators`; `employment_status`, pay, `role_details` jsonb, onboarding checklist, avatar path |
| `employee_pay_components` | Standing allowances and deductions per employee |
| `employee_attendance` | Daily hours and unpaid leave (staff payroll / overtime) |
| `payroll_adjustments` | One-off bonus or deduction for a payroll month |
| `payroll_runs` / `payroll_lines` | Monthly payroll snapshot; lines store computed breakdown jsonb and linked `operator_time_entries` ids |
| Storage `employee-avatars` | Profile photos; path `{organization_id}/{employee_id}/…` |

### 2. Geography & customers

| Table | Purpose |
|-------|---------|
| `villages` | Name, district, travel hub minutes from yard |
| `farmer_groups` | Sarpanch / cooperative groups for pricing |
| `group_pricing_agreements` | Per-service rate overrides, valid seasons |
| `customers` | Unified farmer + commercial; `customer_type`, phone, preferred_language (`hi`/`en`) |
| `fields` | `customer_id`, village, name, `area_acres`, `entered_bigha`, `bigha_factor`, crop season notes |
| `customer_balances` | Materialized or view: outstanding receivables |

### 3. Demand intake

| Table | Purpose |
|-------|---------|
| `enquiries` | Channel: phone, whatsapp, walk_in, missed_call; status; linked customer |
| `communication_records` | Call log, message body, Hindi template sent, staff user |
| `service_requests` | Parsed need: service, field, preferred window, acreage estimate |

### 4. Catalogue & pricing

| Table | Purpose |
|-------|---------|
| `service_catalog_items` | Rotavation, seed drill, combine harvest, straw reaper, tool rental SKUs |
| `service_resource_requirements` | Required machine categories, implements, min operators |
| `rate_cards` | hourly / per_acre / daily; effective dates |
| `price_quote_lines` | Frozen quote on booking |

### 5. Bookings & queue

| Table | Purpose |
|-------|---------|
| `bookings` | Status machine; customer, field, service, season; `queue_position`, fairness metadata |
| `booking_status_history` | Who/when/why |
| `booking_confirmations` | Hindi message text, sent_at, channel |
| `scheduling_conflicts` | Detected overlaps (audit) |

### 6. Resources

| Table | Purpose |
|-------|---------|
| `machines` | Tractor, combine, etc.; registration, category |
| `implements` | Rotavator, seed drill attachment |
| `machine_implement_compatibility` | Valid pairs |
| `tools` | Small tools inventory |
| `operators` | Staff; skills, home village |
| `operator_availability` | Shifts, leave |
| `resource_reservations` | `resource_type`, `resource_id`, `starts_at`, `ends_at`, `booking_id`, travel buffer |

### 7. Dispatch & work

| Table | Purpose |
|-------|---------|
| `work_orders` | Execution unit from booking; assigned machine(s), operator(s) |
| `work_order_events` | arrive, start, pause (rain), resume, complete |
| `job_measurements` | Acres worked, disputed flag, idle minutes |
| `meter_readings` | Hour meter at start/end, odometer optional |
| `farmer_confirmations` | Signature/OTP/name, timestamp, disputed_notes |
| `job_evidence` | Storage paths for photos |
| `fuel_transactions` | Liters, machine_id, work_order_id, rate snapshot |
| `straw_reaper_followups` | Link harvest work_order → suggested reaper booking |

### 8. Fleet lifecycle (Phase 04 extended)

Migration: `supabase/migrations/20261219140000_phase04_fleet_assets.sql` extends Phase 00 core tables (`assets`, `asset_compatibility`, `tool_rentals`, `tool_condition_records`, `maintenance_schedules`, `maintenance_records`, `breakdown_incidents`, `spare_parts`, `inventory_movements`, `deposits`, `notifications`) and adds compatibility views (`machines`, `implements`, `machine_implement_compatibility`, `tools`, `tool_condition_reports`, `maintenance_work_orders`) with RLS enabled.

| Table / View | Purpose |
|--------------|---------|
| `assets` (extended) | Core asset table with `category`, `sku`, `qty_total`, `qty_available`, `daily_rate_inr`, `make_model`, `year_of_purchase` |
| `machines` (view) | Tractors, combines, and straw reapers filtered from `assets` |
| `implements` (view) | Seed drills and attachments filtered from `assets` |
| `machine_implement_compatibility` (view) | Alias over `asset_compatibility` (`machine_id`, `implement_id`) |
| `tools` (view) | Small tools (sprayers, pumps) with SKU, `qty_total`, `qty_available` |
| `tool_rentals` | Checkout/return; deposit amount held; `overdue` status |
| `tool_condition_records` / `tool_condition_reports` | Checkout & return inspection with `condition_grade`, `damage_codes text[]` |
| `maintenance_schedules` | Engine-hour interval + `last_service_engine_hours` snapshot |
| `maintenance_records` / `maintenance_work_orders` | Completed service history linked to optional `spare_part_id` + `spare_part_qty` |
| `breakdown_incidents` | Machine down (`severity`, `status`, `reported_by_role`, `resolution_notes`), notifies mechanic |
| `spare_parts` | SKU, `quantity_on_hand`, `reorder_level` |
| `inventory_movements` | Parts consumed on maintenance/repairs or restocked |
| `deposit_deductions` | Damage deduction header queued for Phase 05 finance settlement |

### 9. Finance

| Table | Purpose |
|-------|---------|
| `invoices` | GST snapshot; zero-rated farm hire lines for Dharti |
| `invoice_lines` | Description, qty, unit, tax_rate, line_total |
| `payments` | cash, upi, bank; reference |
| `payment_allocations` | payment → invoice |
| `deferred_payment_promises` | Post-harvest date, crop linkage |
| `deposits` | Tool rental held funds |
| `deposit_deductions` | Damage charges |
| `refunds` | Deposit balance return |
| `expenses` | Non-fuel opex |
| `operator_time_entries` | Hours per work_order |
| `operator_payouts` | Settlement batches |
| `equipment_loans` | EMI schedule per machine |
| `loan_installments` | Due/paid |
| `subsidy_claims` | Program, amount, status |

### 10. Intelligence prep

| Table | Purpose |
|-------|---------|
| `operational_events` | JSON payload for future analytics |
| `notifications` | In-app + future push |
| `audit_events` | Immutable change log |
| `external_capacity_providers` | Phase G stub |

## Indexes & constraints (critical)

- **Unique queue fairness:** partial index on `bookings(organization_id, service_catalog_item_id, season)` where status in (`queued`,`confirmed`)
- **Reservation exclusion:** `resource_reservations` — btree on `(resource_type, resource_id, tstzrange(starts_at, ends_at))`; use `EXCLUDE USING gist` when PostGIS/tstzrange extension enabled
- **FK cascades:** restrict delete on customers with open invoices
- **Check constraints:** booking status enum; non-negative money; `area_acres > 0`

## RLS pattern (template)

```sql
-- Example policy shape (implement per table in migrations)
create policy "org members select"
  on bookings for select
  using (organization_id in (
    select organization_id from organization_members where user_id = auth.uid()
  ));
```

Role-based write policies: only `dispatcher` confirms bookings; only `accounts` issues invoices.

## Seed data (Dharti scenario)

`supabase/seed.sql` should include:

- 1 org: Dharti Agri Rentals
- 40 villages (subset named), travel times varied
- ~30 fictional farmers, group with discounted seed drill rate
- Fleet counts matching spec (8 tractors, 5 drills, 2 combines, 2 reapers)
- 10 operators
- Sample missed call enquiry, queued booking, rain-delayed work order, disputed acreage job, tool rental overdue, deferred harvest invoice

## TypeScript types

Generate after migrations:

```bash
npx supabase gen types typescript --local > src/types/database.ts
```

## Related

- `DOMAIN_WORKFLOWS.md` — how entities transition
- `docs/prompts/07_INTEGRATION_AND_QA.md` — migration verification