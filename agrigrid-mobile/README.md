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
| `EXPO_PUBLIC_DEMO_MODE` | Set `false` for production — all farm data comes from Supabase |

Never commit `.env` or paste service-role keys into the mobile app.

### Production Supabase

1. Apply ERP migrations through `20261219200000_farmer_app_sync.sql` (and `20261219191000_farmer_self_serve.sql`) in the Supabase SQL editor.
2. Optionally run `agrigrid-erp/supabase/purge_demo_farmers.sql` to remove old demo farmers.
3. Set `EXPO_PUBLIC_DEMO_MODE=false` with your project URL, anon key, and `EXPO_PUBLIC_ORGANIZATION_ID`.
4. Sign up / sign in (email or phone per your Auth settings), complete profile via `upsert_my_farmer_profile`.
5. Add fields, crop seasons, and bookings — data syncs to ERP under RLS. Packages appear when the yard adds `service_packages` rows.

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