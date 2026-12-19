# AgriGrid Mobile

Farmer-facing React Native (Expo) companion for agricultural machinery rental. Pairs with the **agrigrid-erp** Supabase backend.

## Stack

Expo SDK 58 · Expo Router · TypeScript · NativeWind v4 · Reanimated · Gorhom Bottom Sheet · Zustand · Supabase JS

## Setup

```bash
cd agrigrid-mobile
cp .env.example .env
npm install
npm start
```

Scan the QR code with **Expo Go** (SDK 58) or press `a` / `i` for emulators.

### Environment

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL (same as ERP `NEXT_PUBLIC_SUPABASE_URL`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Publishable anon key only |
| `EXPO_PUBLIC_ORGANIZATION_ID` | Tenant org UUID (default: Dharti seed) |
| `EXPO_PUBLIC_DEMO_MODE` | `true` = skip OTP, use `data/seed` snapshot; `false` = live auth + API |

Never commit `.env` or paste service-role keys into the mobile app.

### Hackathon demo (offline / seed snapshot)

1. Leave `EXPO_PUBLIC_DEMO_MODE=true` (default in `.env.example`).
2. Complete onboarding — catalog, bookings, and invoices use `data/seed/` (aligned with `seed.sql`).

### Live Supabase demo

1. Apply ERP migrations including `20261219173000_farmer_mobile_rls.sql`.
2. Run `agrigrid-erp/supabase/seed.sql` on staging.
3. Enable **Phone** auth in Supabase; test OTP or configured SMS provider.
4. Set mobile `.env` with real URL/key and `EXPO_PUBLIC_DEMO_MODE=false`.
5. Sign in with a seeded farmer phone (`9826012345`, `9826023456`, or `9826034567`). First login runs `claim_farmer_profile` to link `customers.auth_user_id`.
6. Equipment tab loads `service_catalog_items`; booking requests insert `bookings` rows when linked.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Expo dev server |
| `npm run typecheck` | TypeScript check |
| `npx expo-doctor` | Dependency health |
| `npm run stitch:pull` | Pull Google Stitch HTML (requires `stitch login`) |

## Docs

- `docs/DESIGN.md` — interim tokens until Stitch designs land
- `docs/DEVELOPMENT.md` — conventions and phase order
- `docs/prompts/` — implementation prompts per phase
- `agrigrid-erp/docs/API_CONTRACTS.md` — shared backend contracts