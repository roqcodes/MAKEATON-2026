# AgriGrid UX audit (2026-12-19)

Concise findings for the production UX refactor. Severity: **C** critical, **H** high, **M** medium, **L** low.

## Route inventory

36 app routes under `src/app`: overview, control-tower, customers, fields, villages, enquiries, bookings, schedule, work-orders, operators, active-jobs, fleet (6), finance (6), admin (7), analytics, login, dev.

## Critical

| ID | Issue | Routes | Root cause | Resolution |
|----|--------|--------|------------|------------|
| C1 | Floating rounded main column eats backdrop contrast | All ERP | `erp-shell` wraps content in `md:rounded-2xl` white panel | Full-bleed shell: emerald well in `main`, white header only |
| C2 | Control tower map/workspace height collapse risk | `/control-tower` | Flex chain + absolute map without guaranteed `min-h-0` grid | `Workspace` layout + explicit grid row flex |
| C3 | Three KPI systems (`Stat`, `MetricCard`, `FleetStatusCard`) | Bookings, fleet, finance | Incremental redesigns | `Stat` / `StatStrip` only; deprecate others |

## High

| ID | Issue | Routes | Resolution |
|----|--------|--------|------------|
| H1 | Page `description` / `crumbs` passed but ignored | Most ERP pages | Title + actions only in UI |
| H2 | Inconsistent list chrome (filters) | ~70% list pages | `FilterBar` + `SearchField` where client filter exists |
| H3 | Tables mix `ErpTable`, raw `Card`, legacy borders | Fleet, finance, ops | Standardize on `ErpTable` |
| H4 | Flat white panels without well contrast | Entity lists | `--background` well + white surfaces + `shadow-soft` |
| H5 | `SplitLayout` min-height can orphan center content | Machinery | Fix flex-1 min-h-0 on row |

## Medium

| ID | Issue | Resolution |
|----|--------|------------|
| M1 | Nested `rounded-2xl` on cards inside cards | `rounded-xl` on operational surfaces |
| M2 | No shared `Page` padding rhythm | `Page` primitive |
| M3 | Hydration warnings in sidebar (dev) | Track separately |

## Low

| ID | Issue | Resolution |
|----|--------|------------|
| L1 | Phase jargon in copy | De-jargon pass (ongoing) |
| L2 | No pagination on large tables | Deferred; client stores only |

## Sample browser check

Overview, customers, control tower: KPI strips and filter/table need visible well behind white cards.

## Out of scope

Backend schema, new libraries, fake metrics, dark theme parity in this pass.