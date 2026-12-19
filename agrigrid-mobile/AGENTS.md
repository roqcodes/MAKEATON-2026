# AgriGrid Mobile — agent guidelines

- Reuse components in `components/ui` and layout helpers; do not duplicate primitives.
- Follow Google Stitch / `docs/DESIGN.md` once design references are attached.
- Keep architecture flat: screens, hooks, Zustand only for shared state.
- Prefer working UI over abstractions, repositories, or offline engines unless requested.
- Use semantic tokens from `constants/theme.ts` and Tailwind theme colors — avoid random hex/spacing.
- Do not add dependencies without a clear feature need; prefer Expo-compatible packages.
- Never commit `.env` or expose service-role keys.
- Farmer mobile uses documented ERP tables + `claim_farmer_profile` RPC (`farmer_mobile_rls` migration).
- Live reads go through `lib/api/*`; fall back to `data/seed` (mirrors `agrigrid-erp/supabase/seed.sql`).
- Preserve navigation, onboarding gate, and tab + assistant pattern when extending phases.