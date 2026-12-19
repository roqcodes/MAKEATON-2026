# Phase 07 — Integration & QA

## Agent instructions

This phase hardens the hackathon deliverable: auth, env docs, tests, mobile API, integration stubs, component showcase, migrations verification.

---

## Phase objective

Deliver **integration, security, QA, and demo readiness**: Supabase Auth UI, RLS verification, `.env.example`, **mobile operator API**, missed-call/WhatsApp **stubs**, org settings (bigha, tax), component showcase, vitest smoke tests, seed narrative, E2E demo script.

---

## Dependencies

Phases 01–06 feature-complete for demo path.

---

## Domain boundaries

**In scope:** `(auth)/*`, `/admin/settings`, `/admin/users`, `src/app/api/**`, `tests/**`, `supabase/seed.sql`, `.env.example`.

**Out of scope:** Production telephony, full Expo app, Phase 08–09.

---

## Required functionality

### Authentication

- Login (email/password or magic link) via Supabase Auth.
- Middleware protects `(erp)/*`.
- `organization_members` role checks in server actions.

### Administration

- `/admin/users` — invite member, assign role.
- `/admin/settings` — timezone `Asia/Kolkata`, **bigha factor**, **GST/tax profile** (farm hire zero-rated template for Dharti).

### Mobile API

Implement `API_CONTRACTS.md` routes under `/api/mobile/v1/**` with JWT validation and idempotency.

### Integration stubs

- `POST /api/integrations/missed-call` → creates enquiry.
- `POST /api/integrations/whatsapp` → creates enquiry with message body.

Shared secret header `X-AgriGrid-Integration-Key`.

### Component showcase

- `/dev/components` — all ERP shared components (dev-only gate).

### QA

- `pnpm test` vitest: conversion, status transitions, payment allocation.
- `pnpm build` CI instruction in README.
- Manual **demo script** in `docs/DEMO_SCRIPT.md` (optional one-pager).

### Seed

- `supabase/seed.sql` completes Dharti narrative (missed call, queue, rain delay, dispute, tool overdue, deferred payment).

---

## Database entities

Verify all RLS policies; `audit_events` populated on critical actions.

---

## Business rules

- Service role key only in server env; never `NEXT_PUBLIC_*`.
- Demo mode flag when Supabase missing.

---

## Security checklist

- [ ] RLS on all tenant tables
- [ ] Role gates on invoices/payments
- [ ] Integration endpoints rate-limited / secret
- [ ] Storage policies for evidence bucket

---

## Edge cases

- Auth session expired mid-form → friendly re-login.
- Mobile sync duplicate idempotency key → 200 with original result.

---

## Acceptance criteria

1. New developer runs README steps and logs in.
2. Mobile POST complete job updates WO (curl test).
3. Missed-call webhook creates enquiry.
4. Tests pass in CI locally.
5. Full demo path walkable in 10 minutes.
6. **R57–R61, R67, R69** matrix Done.

---

## Tests

- Auth middleware redirect
- Mobile completion idempotency
- Webhook enquiry creation

---

## Exclusions

- Production WhatsApp BSP
- Penetration test

---

## Definition of done

Hackathon-ready repo; PROGRESS shows Phases 01–07 Done where applicable.

---

## Documentation updates

README setup; `API_CONTRACTS.md` final paths; `PROGRESS.md` blockers cleared; matrix statuses audited.