# Phase 01 — Customers & Demand

## Agent instructions

Inspect `agrigrid-erp` before editing. Follow `AGENTS.md`, `DESIGN_SYSTEM.md`, and `DATABASE_SCHEMA.md`. Do not break `/overview` or shell components. Coordinate with technical lead on migrations.

---

## Phase objective

Implement **Domain A — Customer and demand management**: farmers/commercial customers, villages, fields (bigha→acre), farmer groups & group pricing hooks, service catalogue admin, enquiries (including **missed calls**), communication log, and service requests—feeding the booking pipeline in Phase 02.

---

## Business context

Dharti Agri Rentals serves ~1,200 farmers across **40 villages** near Indore. Intake is chaotic: phone calls, **missed calls**, WhatsApp, walk-ins. Staff must match phone numbers, record fields in **bigha** (MP Indore factor **0.625** acres/bigha default), apply **group pricing** for village cooperatives, and send **Hindi booking confirmations** (logged even if manually copied to WhatsApp).

---

## Dependencies & prerequisites

| Prerequisite | Owner |
|--------------|-------|
| Migrations: organizations, villages, customers, fields, groups, enquiries, catalogue | Technical lead |
| Supabase Auth + org membership (minimal) | Phase 07 or lead parallel |
| Shared ERP table/form components (extend `components/erp`) | This phase |

**Blocked without:** customer/field/enquiry tables and RLS.

---

## Domain boundaries

**In scope:** `src/features/customers/**`, routes `/customers`, `/fields`, `/villages`, `/enquiries`, `/admin/services`.

**Out of scope:** booking allocation (Phase 02), work orders (03), invoices (05), live WhatsApp API (07 stub only).

---

## Required functionality

### Customers (`/customers`)

- List with search (name, phone), filters (village, type, has balance flag read-only until finance).
- Create/edit farmer vs commercial customer; primary phone; `preferred_language` (`hi`/`en`).
- Detail drawer: fields, recent enquiries, service history placeholder for bookings.

### Villages & groups (`/villages`)

- Village list with travel minutes from yard (for Phase 02).
- Farmer groups: name, linked villages/farmers, active **group pricing agreement** summary (rates per service SKU).

### Fields (`/fields`)

- CRUD per customer: name, village, crop note.
- **Dual unit entry:** bigha input + readonly computed **acres** using org factor; persist `area_acres`, `entered_bigha`, `bigha_factor` snapshot on save.
- Show canonical acres prominently for dispatchers.

### Enquiries (`/enquiries`)

- Create enquiry: channels `phone`, `whatsapp`, `walk_in`, **`missed_call`**.
- Phone lookup → link or create customer.
- Timeline of `communication_records` (notes, callback outcome).
- Actions: **Convert to service request** (service type, field, preferred date window, acreage estimate).

### Service catalogue (`/admin/services`)

- CRUD `service_catalog_items`: rotavation, seed drill, combine harvest, straw reaper, tool rental categories.
- Link resource requirements metadata (text/json) for Phase 02 compatibility checks.

### Hindi confirmation (template)

- Server-side template builder for booking confirmation (used in Phase 02); expose preview function + stored template strings in `src/lib/domain/messages/hi.ts`.

---

## Database entities

`customers`, `villages`, `farmer_groups`, `group_pricing_agreements`, `fields`, `enquiries`, `communication_records`, `service_requests`, `service_catalog_items`, `service_resource_requirements`, `organization_settings`.

---

## Business rules & state transitions

| Entity | Rules |
|--------|-------|
| Customer | Unique phone per org (soft duplicate warning) |
| Field | `area_acres = entered_bigha * bigha_factor` when bigha provided |
| Enquiry | open → converted \| closed; missed_call auto-tags priority |
| Service request | Must reference customer + service + (field \| acreage estimate) |
| Group pricing | Active agreement overrides default rate card at quote time (Phase 02) |

---

## Routes & interfaces

| Route | UI |
|-------|-----|
| `/customers` | Table + detail drawer + form |
| `/fields` | Table filtered by customer/village |
| `/villages` | Tabs: villages \| groups |
| `/enquiries` | Inbox + detail + convert wizard |
| `/admin/services` | Catalogue table + editor |

Replace `ModulePlaceholder` on these routes when functional.

---

## Shared components

Add/reuse: `DataTable`, `FilterBar`, `EntityDrawer`, `EmptyState`, `PhoneInput`, `BighaAcreField` (paired inputs), `ActivityTimeline` for enquiry history.

---

## API & services

`src/lib/services/customers.ts`, `enquiries.ts`, `catalogue.ts`:

- `matchCustomerByPhone`
- `createEnquiry`, `addCommunicationRecord`
- `convertToServiceRequest`
- `upsertFieldWithConversion`
- `getActiveGroupRate(customerId, serviceId)`

Server Actions only for mutations.

---

## Loading, empty, error states

- Skeleton rows on tables; empty states with CTA “Log missed call”.
- Hindi template load failure → show English fallback + warning toast.

---

## Security

- RLS: org-scoped CRUD; `read_only` role cannot mutate.
- PII: no export of phone lists without role check.
- Validate phone E.164 or local 10-digit pattern for India.

---

## Edge cases

- Same phone two farmers → clerk merge flow (future); show warning.
- Bigha factor changed org-wide → old fields retain snapshot factor.
- Commercial customer with no fields → service request uses estimated acres only.
- Enquiry without callback → remains open; overdue styling after 24h configurable.

---

## Acceptance criteria

1. Create **missed call** enquiry, link customer, log callback, convert to service request with field acres from bigha.
2. Village and group visible; group agreement visible on customer detail.
3. Service catalogue lists combine, seed drill, straw reaper, tool types.
4. Hindi template renders correct interpolations for demo farmer (screenshot or unit test).
5. Requirements **R01–R10, R06–R08** → In progress/Done in matrix.

---

## Required tests

- Unit: bigha→acre conversion, template interpolation.
- Integration: create enquiry → service request with mocked Supabase.
- E2E (optional): create customer smoke.

---

## Exclusions

- Booking confirmation send automation
- WhatsApp webhook (Phase 07)
- Map view of villages

---

## Definition of done

All five routes functional against Supabase seed; placeholders removed; `PROGRESS.md` Phase 01 updated; lint/build pass.

---

## Documentation updates

- `DATABASE_SCHEMA.md` if columns differ
- `REQUIREMENTS_MATRIX.md` R01–R10
- `API_CONTRACTS.md` if new public endpoints