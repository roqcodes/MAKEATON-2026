# AgriGrid — Design System

Premium agricultural operations UI: **light emerald well** (`#e4f2ea` / `--background`), **pure white** surfaces (`--canvas`), forest green accents, and **subtle** shadows. Full-bleed shell (no floating rounded app frame). See [`UX_ARCHITECTURE.md`](./UX_ARCHITECTURE.md).

## Principles

- One focal region per screen; secondary actions stay quiet (outline/ghost).
- Separate regions with spacing and surface tone—not stacked borders.
- No page subtitles or breadcrumb chrome; titles only in `PageHeader`.
- Tabular numerals on all money, hours, and queue figures.
- Motion 180–320ms, spring easing (`--ease-spring`); honour `prefers-reduced-motion`.
- Extend via `src/components/erp/*` and semantic tokens—no ad-hoc hex on feature pages.

## Color tokens (`src/app/globals.css`)

| Token | Role | Value |
|-------|------|-------|
| `--background` | Content well behind white cards | `#e4f2ea` |
| `--canvas`, `--card`, `--popover` | Panels, tables, KPIs, modals | `#FFFFFF` |
| `--surface` | Alias of canvas (legacy) | `#FFFFFF` |
| `--muted` | Row hover / chips only—not card fills | `#f4f6f5` |
| `--accent` | Sidebar active, subtle highlights | `#eef6f1` |
| `--foreground` / `--ink` | Primary text | `#0E1A14` |
| `--primary` | Brand, map markers | `#14503B` |
| `--harvest` | Bright CTA green | `#16A34A` |
| `--hairline` / `--border` | Rare dividers | green at ~12% opacity |
| `--muted-foreground` | Labels, meta | `#5A6B62` |
| `--success` / `--warning` / `--destructive` / `--info` | Status semantics | see `globals.css` |

Tailwind: `bg-background` for backdrop, `bg-canvas` for white surfaces. Utilities: `acrylic` / `acrylic-panel` (solid white + hairline border), `shadow-soft` (default elevation), `shadow-float` / `shadow-drop` ( sparingly).

**Do not** hardcode hex in feature routes.

## Typography

| Role | Stack |
|------|--------|
| UI & headings | **Plus Jakarta Sans** (`--font-sans`, `next/font` in `layout.tsx`) |
| Registration IDs, codes | **JetBrains Mono** (`--font-mono`) |
| Display titles | `font-display` + `tracking-tight` |

Previous Geist setup had a broken `--font-sans: var(--font-sans)` loop; always wire `@theme` `--font-sans` to the loaded font variable.

## Spacing & radius

- Page rhythm: **12px (`gap-3`)** between major blocks on mobile, **16px (`md:gap-4`)** on desktop—via `.erp-page-body` only. Avoid stacking `space-y-*` on top of `erp-page-body` (double gaps).
- Section grids: prefer `gap-4`; reserve `gap-6+` for rare marketing-style layouts.
- Base `--radius`: `0.875rem`; interactive controls use `rounded-xl`.
- Operational cards/tables: `rounded-xl` + `shadow-soft`.
- Standard pages: `PageBody` / `erp-page-body` (`p-4 md:p-5`, `gap-3 md:gap-4`, `bg-background`).
- Full-height ops pages: `Workspace` + `SplitLayout` with `min-h-0` flex chain for maps.

## Layout shell

| Piece | Location | Behaviour |
|-------|----------|-----------|
| Sidebar | `AppSidebar` | Collapsed icons + flyout submenus; expanded collapsible groups from `navigation.ts` |
| Mobile bottom bar | `MobileBottomNav` | Primary routes + menu |
| Top bar | `AppHeader` | Search trigger → `CommandPalette` (Ctrl/Cmd+K), clock, user |
| Full nav | `NavMenuSheet` | Grouped list from `navigation.ts` |
| Fleet sub-routes | Sidebar nav | Machinery, tools, rentals, etc. via `navigation.ts` (no in-layout tab bar) |
| Three-pane pages | `SplitLayout` | Filter rail \| canvas \| detail; mobile bottom sheets |

`PageHeader`: title + optional `actions` / `meta` only—`description` and `crumbs` props are ignored.

## ERP components (`src/components/erp/`)

| Component | Use |
|-----------|-----|
| `PageHeader` | Screen title + actions |
| `PageBody` / `Page` | Scroll content on emerald well |
| `Workspace` | Full-height operational pages |
| `SplitLayout` | Vertical 3-split for tower, fleet, future ops views |
| `FilterRail` / `FilterSection` | Left filter column |
| `SearchSelect` | Combobox search-and-select (season, category, status) |
| `Stat` / `StatStrip` | Inline KPIs with optional Lucide `icon` + `tone` |
| `ErpTable` | Shared table shell (`rounded-xl`, `shadow-soft`) |
| `FilterBar` / `SearchField` | List-page search & filters |
| `FormField` / `FormSection` | Drawer forms (`erpControlClass` on inputs) |
| `AssetCard` | Photo-first fleet tile |
| `MapPanel` | MapLibre GL map (OSM raster, desaturated) |
| `ResourceTimeline` | Maintenance / activity lists |
| `MetricCard` / `FleetStatusCard` | Legacy wrappers over `Stat`—use `StatStrip` + `Stat` on pages. No KPI hint subtitles. |
| `StatusBadge` | Booking/ops status colours |

## Imagery

- Machinery photos: Unsplash via `next/image`, URLs in `src/lib/media/asset-imagery.ts`.
- `next.config.ts` allows `images.unsplash.com`.
- Gradient fallback on image error inside `AssetCard`.

## Maps

- Dependency: `maplibre-gl`.
- Village coordinates (demo): `src/lib/geo/village-coordinates.ts`.
- Style: light desaturated OSM; markers scale with receivable emphasis on control tower.

## Buttons

- Default primary: forest green.
- High-intent CTA: `variant="harvest"`.
- Icon-only controls require `aria-label`.

## Tables

- Wrap every data table in `ErpTable`; use `flush` when the body is only `EmptyState`.
- Sticky uppercase headers on white (`bg-canvas`), row hover `bg-muted/30`, cell padding `px-4 py-2.5`.
- Do not use gray slab backgrounds (`bg-muted/40+`) for whole cards or map gutters—use `bg-background` or `bg-canvas`.

## Status colours

Central mapping in `StatusBadge` / `AssetStatusBadge` aligned with `src/lib/domain/status.ts`.

## Forms

- shadcn + RHF + Zod; inputs `rounded-xl`.
- Labels concise; no helper paragraphs unless validation requires it.

## Mobile

- `useIsMobile()` breakpoint 768px.
- `SplitLayout` panes become bottom sheets.
- Safe area on bottom nav (`env(safe-area-inset-bottom)`).

## Do / Don’t

| Do | Don’t |
|----|--------|
| Use `SplitLayout` for dense ops screens | Five-up KPI card walls |
| SearchSelect for enums with many values | Long native `<select>` lists |
| Semantic tokens | Random Tailwind palette classes |
| `font-mono` for reg numbers | Mixing extra font families |