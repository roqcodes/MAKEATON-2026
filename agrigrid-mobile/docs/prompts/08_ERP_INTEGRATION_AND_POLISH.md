# Phase 08 — ERP Integration & Polish

## Objective

Wire Supabase auth + farmer-scoped queries; align with **agrigrid-erp** schema; polish for demo.

## Required screens

- Auth: phone/OTP or magic link per ERP decision.
- Profile sync with ERP customer record.

## Functional expectations

- Replace `data/mock` with Supabase reads/writes per documented contracts.
- Error handling, retry, session refresh.
- Performance pass on lists; image caching via `expo-image`.

## Navigation

- Unauthenticated users → auth stack before tabs.

## Data requirements

- Confirmed RLS policies for farmer app role.
- Shared types or OpenAPI from ERP team (optional).

## Interaction states

- Auth errors, session expired, stale data refresh.

## Acceptance criteria

- [x] Supabase client + phone OTP auth; farmer RLS migration in ERP; mock fallback + demo banner.
- [x] Catalogue/booking reads & draft insert via anon JWT; profile sync from `customers`.
- [x] README + `.env.example` (demo phones, no secrets). Run `npm run typecheck` / `expo-doctor`.