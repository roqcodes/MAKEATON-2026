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
| `data/seed/` | Static mirror of `agrigrid-erp/supabase/seed.sql` (stable UUIDs) |
| `lib/api/*` | Supabase reads/writes when `useLiveBackend` |
| `lib/demo-mode.ts` | Seed fallback + banners |

After `claim_farmer_profile`, `syncFarmFieldsFromErp` hydrates `useFarmStore.fields` from `fields`.

## Dev probe

Home screen (`__DEV__`) includes gesture/haptic/bottom-sheet checks.

## Phases

Prompts `docs/prompts/02`–`08` are implemented. ERP farmer RLS: `agrigrid-erp/supabase/migrations/20261219173000_farmer_mobile_rls.sql` (+ invoice items follow-up).