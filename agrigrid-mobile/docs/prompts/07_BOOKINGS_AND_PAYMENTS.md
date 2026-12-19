# Phase 07 — Bookings & Payments

## Objective

Track bookings end-to-end and show invoices / outstanding balance (read-only until payment SDK).

## Required screens

- Bookings list + detail (`/(tabs)/bookings`, `/booking`).
- Invoice list + detail (route TBD under profile or bookings).
- Payment status chips.

## Functional expectations

- Timeline of booking states (pending → confirmed → completed).
- PDF/link placeholder for invoices.
- Clear “pay at yard / UPI coming soon” if no gateway.

## Navigation

- Notifications optional later; deep link to booking id.

## Data requirements

- ERP bookings + finance tables when RLS allows farmer role.

## Interaction states

- Empty, loading, pull-to-refresh, payment overdue emphasis.

## Acceptance criteria

- [x] `/booking/[id]` status timeline (Stitch #12) + list chips + pull-to-refresh.
- [x] `/invoices` + `/invoices/[id]` mock invoices, overdue emphasis, PDF placeholder.
- [x] Pay at yard / UPI copy — no payment SDK or service-role keys.