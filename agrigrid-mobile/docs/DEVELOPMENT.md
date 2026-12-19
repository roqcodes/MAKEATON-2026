# Development

## Entry flow

`app/index.tsx` hydrates `useAppStore` + `useAuthStore` →

1. **Live backend** (`EXPO_PUBLIC_DEMO_MODE=false` + Supabase env): `/(auth)/phone` until session.
2. **Onboarding** `/(onboarding)` until profile captured (skipped when ERP profile sync succeeds).
3. Main tabs `/(tabs)`.

## Navigation

- Tabs: Home, Equipment, My Farm, Bookings.
- Center **mic** opens `/assistant` (modal), not a fifth tab.
- Feature stacks: `/equipment`, `/booking`, `/fields`, `/crops`, `/packages`, `/profile`, `/invoices`, `/(auth)`.

## Data

| Layer | Role |
|-------|------|
| `data/seed/` | Type re-exports only — production data is Supabase |
| `lib/api/*` + `hooks/*` | Live reads/writes when `useLiveBackend` |
| Zustand | UI/session only (language, booking draft, assistant) |

After sign-in, `upsert_my_farmer_profile` links the farmer; screens load fields/bookings via hooks (`useFields`, `useFarmerBookings`, …).

## Dev probe

Home screen (`__DEV__`) includes gesture/haptic/bottom-sheet checks.

## Phases

Prompts `docs/prompts/02`–`08` are implemented. ERP farmer RLS: `agrigrid-erp/supabase/migrations/20261219173000_farmer_mobile_rls.sql` (+ invoice items follow-up).