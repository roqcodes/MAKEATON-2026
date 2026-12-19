# Phase 05 — Seasonal Packages

## Objective

Browse and request bundled machinery packages for a crop season.

## Required screens

- Package catalogue (`/packages`).
- Package detail: included services, indicative pricing, request CTA.

## Functional expectations

- Tie package request to active crop season when present.
- Explain deposit/confirmation copy (static until finance integration).

## Navigation

- Home or My Farm → `/packages` → request flow → bookings tab.

## Data requirements

- Mock package definitions; ERP pricing packages when exposed.

## Interaction states

- No active season warning; package unavailable.

## Acceptance criteria

- [x] Catalogue `/packages` + detail `/packages/[id]` (Stitch #11).
- [x] Links active crop season/field; village group toggle; deposit copy.
- [x] Request logs `PackageBookingPayload` (dev) + adds pending booking.