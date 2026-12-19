# Phase 03 — Equipment & Booking

## Objective

Equipment discovery and rental request submission (frontend flows; ERP booking API when ready).

## Required screens

- Equipment catalogue list and detail (`/equipment`, tab).
- Booking create: service/equipment, field, date window, notes.
- Booking confirmation summary.

## Functional expectations

- Filter/search on catalogue (client-side mock first).
- Form validation before submit; success + error toasts.
- Status badges for availability.

## Navigation

- Tab Equipment → detail stack → booking stack.
- Return to `/(tabs)/bookings` after submit.

## Data requirements

- `data/mock` equipment SKUs; swap for ERP catalogue + availability endpoints.
- Do not invent table names—mirror ERP service catalogue contracts.

## Interaction states

- Loading skeleton, empty catalogue, unavailable equipment, submit loading.

## Acceptance criteria

- [x] Discovery tab + `/equipment/[id]` + `/booking/request` + `/booking/confirm` (Stitch #3–#5).
- [x] Shared UI; mock catalogue maps to `service_catalog_items` fields conceptually.
- [x] Submit adds booking + navigates to `/(tabs)/bookings`.