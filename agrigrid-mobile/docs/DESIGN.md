# Design foundation

**Source:** [Google Stitch project](stitch/PROJECT.md) — AgriGrid Mobile App Design (`17922696477325583687`). Run `npm run stitch:pull` after `npx @google/stitch login` to refresh HTML references under `docs/stitch/screens/`.

Phase 02 implements screens **01 Welcome & Language** and **02 Personalized Home**; tune spacing/type against pulled HTML when available.

Interim tokens (aligned with agrigrid-erp):

| Token | Value |
|-------|--------|
| Primary | `#164E3C` |
| Background | `#F7F8F3` |
| Surface | `#FFFFFF` |
| Text | `#18241E` |
| Muted | `#5C6B63` |

Typography: **Noto Sans** (Expo Google Fonts) for Latin and Indian scripts.

Spacing: 4 / 8 / 16 / 24 / 32. Radius: 8 / 12 / 16.

Use `components/ui/*` and Tailwind classes mapped in `tailwind.config.js`.