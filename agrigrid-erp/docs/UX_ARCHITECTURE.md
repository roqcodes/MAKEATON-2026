# AgriGrid UX architecture

Canonical layout and component contracts for the AgriGrid ERP shell. See also [`UX_AUDIT.md`](./UX_AUDIT.md) and [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).

## Visual system

- **Canvas (well):** `--background` (`#e4f2ea`) — visible around white surfaces on list/dashboard pages.
- **Surface:** `--canvas` / `--card` (pure white), `rounded-xl`, `shadow-soft`, `border-border/60`.
- **Shell:** Full-bleed sidebar + header; **no** floating rounded frame around the whole app. Only `main` scrolls on standard pages.

## Layout primitives

| Primitive | Use when | Location |
|-----------|----------|----------|
| `PageHeader` | Every route — title, optional `meta`, `actions` | `@/components/erp/page-header` |
| `PageBody` | Standard scroll content below header | `@/components/erp/page-header` |
| `Workspace` | Control tower, machinery, schedule-style full-height layouts | `@/components/erp/workspace` |
| `SplitLayout` | Real left / center / right panes (queues \| map \| detail) | `@/components/erp/split-layout` |

**`PageBody`** applies the `erp-page-body` utility (flex column, emerald well padding).

**`Workspace`** is `flex min-h-0 flex-1 flex-col overflow-hidden` — pair with `SplitLayout` `className="min-h-0 flex-1"` and `min-h-0` chains for maps/timelines.

## Route archetypes

| Archetype | Routes | Pattern |
|-----------|--------|---------|
| Dashboard | `/overview`, `/analytics` | `PageHeader` + `PageBody` + optional `StatStrip` + tables/widgets |
| Entity management | `/customers`, `/fields`, `/villages`, `/enquiries`, `/operators`, `/admin/users`, `/admin/people`, `/admin/services`, `/admin/pricing` | `PageHeader` + `PageBody` + `FilterBar` where filtered + `ErpTable` + drawer forms (`FormField`) |
| Operational workspace | `/control-tower`, `/schedule`, `/work-orders`, `/active-jobs` | `Workspace` + `StatStrip` (when metrics exist) + board/split content |
| Visual assets | `/fleet/machinery` | `Workspace` + `SplitLayout` + `SearchField` / `FilterRail` |
| Transactional lists | `/bookings`, `/fleet/tools`, `/fleet/tool-rentals`, `/fleet/maintenance`, `/fleet/breakdowns`, `/fleet/spare-parts` | `PageHeader` + `PageBody` + `StatStrip` + `ErpTable` |
| Finance | `/finance/*`, `/admin/payroll` | Same as transactional lists; money columns right-aligned |
| Settings | `/admin/settings` | `PageHeader` + `PageBody` + forms |
| Auth / dev | `/login`, `/dev/*` | Minimal chrome |

## Component contracts

- **Metrics:** `Stat` inside `StatStrip` only. `MetricCard` / `FleetStatusCard` are thin wrappers over `Stat` — prefer `StatStrip` at page level. No jargon hint subtitles on KPIs.
- **Tables:** `ErpTable` wrapping shadcn `Table`. Sticky header, row hover. No gray slab wrappers.
- **Filters:** `FilterBar`, `SearchField`, `erpControlClass` on in-memory filtered lists.
- **Forms:** `FormField` / `FormSection` in drawers and dialogs; consistent control height.
- **Status:** `StatusBadge`, `AssetStatusBadge` — do not invent new status color systems.

## Rules for new work

1. Pick an archetype before adding UI.
2. Do not add new card or KPI styles.
3. Do not add metrics that are not computed from existing stores/APIs.
4. `PageHeader` `description` / `crumbs` props are deprecated and ignored — remove when touching a file.