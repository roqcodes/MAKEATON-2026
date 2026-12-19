# AgriGrid — Design System

## Principles

- Operational **control-system** density (Linear / Stripe / Samsara-inspired), not generic SaaS or cliché farm imagery.
- Light theme first; semantic tokens ready for dark mode.
- Tabular numerals for metrics and currency (`font-variant-numeric: tabular-nums` on financial components).
- Motion 120–250ms; respect `prefers-reduced-motion`.

## Color tokens

Implemented in `src/app/globals.css`:

| Token | Role | Value |
|-------|------|-------|
| `--primary` | Actions, brand | `#164E3C` |
| `--canvas` / `--background` | App background | `#F6F7F4` |
| `--surface` / `--card` | Panels | `#FFFFFF` |
| `--foreground` | Primary text | `#18241E` |
| `--warning` | Cautions, seasonal alerts | `#D99B45` |
| `--success` | Completed, paid | `#1F7A4F` |
| `--destructive` | Errors, breakdowns | theme destructive |
| `--info` | Informational | `#2B6CB0` |

Use Tailwind utilities mapped via `@theme inline` (`bg-primary`, `text-muted-foreground`, `bg-canvas`, etc.). **Do not** hardcode hex in feature pages.

## Typography

- **Sans:** Geist (via `geist` package / `next/font`).
- **Scale:** Page titles via `PageHeader`; section titles  text-sm font-medium text-muted-foreground uppercase tracking-wide for ERP section labels.
- **Numbers:** `className="tabular-nums"` on `MetricCard`, currency columns, queue positions.

## Spacing & radius

- Base radius `--radius` ~ `0.625rem`; cards use `rounded-lg`.
- Page content: max-width container in `ErpShell`; consistent `gap-6` vertical rhythm.

## ERP components (`src/components/erp/`)

| Component | Use |
|-----------|-----|
| `PageHeader` | Title, description, actions slot |
| `MetricCard` | KPI with trend / subtitle |
| `StatusBadge` | Maps operational/booking status to semantic colors |
| `ModulePlaceholder` | Phase-scaffolded routes (temporary) |

**To add in feature phases (reuse everywhere):**

- `DataTable` wrapper (TanStack Table + shadcn table)
- `FilterBar`, `DateRangePicker`
- `EntityDrawer`, `ConfirmDialog`
- `ActivityTimeline`, `FinancialSummary`
- `EmptyState`, `ErrorState`, `TableSkeleton`
- `ChartCard` (Recharts container)

## Status colors

Align UI badges with `operationalStatuses` and `bookingStatuses`:

| Semantic | Status examples |
|----------|-----------------|
| Neutral/muted | draft, enquiry |
| Info | pending, quoted, queued |
| Primary | scheduled, confirmed |
| Warning | in_progress, overdue, disputed |
| Success | completed, paid |
| Destructive | cancelled, breakdown, no_show |

Implement mapping in `StatusBadge`—extend centrally when adding statuses.

## Layout shell

- `ErpShell`: sidebar + header + main.
- `AppSidebar`: grouped nav from `src/config/navigation.ts`; show `planned` badge for Intelligence routes.
- `CommandPalette`: cmdk-based; extend with entity search in Phase 01+.
- `AppHeader`: org context (Dharti Agri Rentals), notifications entry (stub until Phase 07).

## Forms

- shadcn `Form` patterns with RHF + Zod.
- Land area: dual input bigha + computed acres (read-only) using org `bighaToAcreFactor` from `site.ts` / DB settings.
- Hindi confirmation preview: read-only template block on booking confirm (Phase 01/02).

## Charts

- Recharts inside card with muted gridlines; primary green series for utilization.
- Season selector (Kharif / Rabi) on control tower pages.

## Accessibility

- Focus rings via `--ring`.
- Icon buttons require `aria-label`.
- Table headers scope="col"; sortable columns keyboard accessible.

## Component showcase

**Planned route:** `/dev/components` (development only)—gallery of ERP components. Gate with `NODE_ENV === 'development'`. Phase 07 acceptance.

## Do / don't

| Do | Don't |
|----|--------|
| Reuse `erp` components | Per-page custom card styles |
| Use semantic tokens | Gradient hero sections |
| Show planned badges | Fake “AI optimized” labels |
| Hindi copy in dedicated i18n strings | Mix Hindi into random UI chrome |