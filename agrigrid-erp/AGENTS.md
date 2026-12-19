# AgriGrid — Agent & Contributor Instructions

Authoritative rules for human developers and AI coding agents working in `agrigrid-erp`.

## Core product scope

AgriGrid is an agricultural equipment rental ERP. Active navigation is eight domains: Overview, Customers, Bookings, Operations, Fleet, Workforce, Finance, Settings. See `docs/CORE_ERP_AUDIT.md`.

Do not add AI agents, digital twin, marketplace, or extra dashboards to primary navigation. Deferred work lives in `docs/FUTURE_ROADMAP.md`.

Supabase is the only source of operational records. Pages load an organization snapshot on each request and write mutations through server actions. Do not add a second in-memory business database, demo dataset, or silent mock fallback.

## Before you change anything

1. Read `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, and the phase prompt for your assignment (`docs/prompts/0x_*.md`).
2. Inspect existing code under the target domain (`src/features/*` when present, else `src/app/(erp)/*`).
3. Check `docs/PROGRESS.md` and `docs/REQUIREMENTS_MATRIX.md` for ownership and status.
4. **Do not** overwrite working functionality or introduce alternate patterns (second data-fetch layer, duplicate status enums, ad-hoc colors).

## Architecture rules

- **Modular monolith:** presentation → application services → domain → Supabase data access.
- Business logic lives in `src/lib/domain/*` and `src/lib/services/*`, not in React components.
- Financially sensitive or conflict-prone mutations run **server-side** (Server Actions, Route Handlers, or Postgres functions)—never multi-step client-only booking/payment flows.
- Use existing status vocabularies in `src/lib/domain/status.ts` or extend them centrally—do not fork per page.
- UUID PKs, `numeric` for money and land area, canonical acres in DB with stored bigha input + conversion factor snapshot.

## Database

- **No independent schema changes.** All migrations via `supabase/migrations/` by technical lead (or approved PR).
- Enable RLS on tenant tables; never use service role in browser code.
- Update `docs/DATABASE_SCHEMA.md` when entities change.

## UI

- Follow [`docs/UX_ARCHITECTURE.md`](docs/UX_ARCHITECTURE.md): pick a route archetype, use `PageHeader` + `PageBody` or `Workspace`, `StatStrip` for KPIs, `ErpTable` for lists.
- Use `src/components/erp/*` and `src/components/ui/*` only—no new button/card design systems on feature pages.
- Use semantic CSS variables from `globals.css`—no random hex in components. Emerald well (`bg-background`) + white surfaces (`bg-canvas`).
- Do not add KPIs or charts unless data is already computed in stores/services.
- Mark incomplete nav items with `badge: "planned"` in `navigation.ts` when appropriate.

## Dependencies

- Package manager: **npm** only; commit `package-lock.json`.
- No new UI frameworks or state libraries without approval.
- Compatible stack: Next 15, React 19, Supabase, TanStack Query/Table, RHF+Zod, Motion, Recharts.

## Security

- No secrets in git; use `.env.local` (document keys in `.env.example` when added).
- Validate all inputs with Zod; enforce org membership server-side.
- Audit log for booking status changes, invoice issuance, payment allocation.

## Testing & quality

Before merge: `npm run lint`, `npm run build`, and tests applicable to your change (`npm test`).

## Git workflow

- Short-lived branches: `feature/01-customers-list`, etc.
- One phase domain per PR when possible to reduce conflicts.
- Do not repository-wide refactor unrelated to your task.

## File ownership (default)

| Area | Owner |
|------|--------|
| `supabase/migrations/*`, `docs/DATABASE_SCHEMA.md`, `docs/API_CONTRACTS.md` | Technical lead |
| `src/components/erp/*`, `src/components/layout/*`, `globals.css` | ERP lead (coordinate before large changes) |
| `src/features/<domain>/*`, matching `src/app/(erp)/...` routes | Assigned phase developer |
| `docs/prompts/*`, `REQUIREMENTS_MATRIX.md` | Tech lead + PM |

## Demo vs production data

- Development/demo metrics: `src/lib/dev/*` and clearly labeled UI copy.
- Never hardcode real farmer PII; seed uses fictional names.

## Mobile (Expo)

- Shared contracts in `docs/API_CONTRACTS.md`.
- Offline queue is **not** authoritative for scheduling or payments; server wins on conflict.

## When stuck

- Update `docs/PROGRESS.md` blockers.
- Prefer extending existing services over new endpoints.
- Phases 08–09 are **not** to be implemented before 01–07 acceptance.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
