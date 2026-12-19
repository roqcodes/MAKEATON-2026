# AgriGrid — Architecture

## System context

```text
                    ┌─────────────────────────────────────┐
                    │  Channels (future)                   │
                    │  Phone · WhatsApp · Expo farmer app  │
                    └──────────────┬──────────────────────┘
                                   │
                                   v
┌──────────────┐    HTTPS     ┌────────────────────────────────────┐
│  Browser     │◄────────────►│  Next.js 15 (agrigrid-erp)          │
│  ERP users   │              │  App Router · Server Components       │
└──────────────┘              │  Server Actions / Route Handlers      │
                              └──────────────┬───────────────────────┘
                                             │
              ┌──────────────────────────────┼──────────────────────────────┐
              │                              │                              │
              v                              v                              v
     ┌────────────────┐            ┌─────────────────┐           ┌──────────────────┐
     │ Supabase Auth  │            │ PostgreSQL +    │           │ Supabase Storage │
     │ (JWT / cookies)│            │ RLS + PostGIS   │           │ evidence photos  │
     └────────────────┘            │ (future geo)    │           └──────────────────┘
                                  └────────┬────────┘
                                           │
                                           │  REST / sync API (Phase 07)
                                           v
                                  ┌─────────────────┐
                                  │ Expo operator   │
                                  │ app (separate)  │
                                  │ SQLite offline  │
                                  └─────────────────┘
```

## Layering (modular monolith)

| Layer | Location | Responsibility |
|-------|----------|----------------|
| **Presentation** | `src/app`, `src/components` | Routes, layouts, forms, tables; minimal logic |
| **Application** | `src/lib/services/*` | Use-cases: `confirmBooking`, `allocateResources`, `issueInvoice` |
| **Domain** | `src/lib/domain/*` | Status machines, pricing rules, unit conversion, invariants |
| **Validation** | `src/lib/validation/*` | Zod schemas shared by client + server |
| **Data access** | `src/lib/supabase/*`, SQL functions | Typed queries, transactions |
| **Integration** | `src/app/api/*` | Webhooks stubs, mobile sync, future telephony |

**Rule:** components call services; services call Supabase with user-scoped clients (anon + RLS) on the server. Service role only in trusted server contexts (cron, admin repair jobs)—never exposed to client bundles.

## Repository layout (current & target)

```text
agrigrid-erp/
  AGENTS.md
  README.md
  docs/                    # product + architecture (this tree)
  src/
    app/
      (auth)/              # planned: login, callback
      (erp)/               # authenticated ERP routes
      api/                 # mobile + integration endpoints
    components/
      ui/                  # shadcn primitives
      erp/                 # domain-agnostic ERP building blocks
      layout/              # shell, sidebar, header
    features/              # per-domain modules (populate in Phases 01–06)
      customers/
      bookings/
      scheduling/
      operations/
      fleet/
      maintenance/
      finance/
      analytics/
    lib/
      supabase/
      domain/
      services/
      validation/
      dev/                 # demo seed only
    config/                # navigation, site
  supabase/
    migrations/            # authoritative schema (to be populated)
    seed.sql
  tests/
```

Phase 00 delivered shell, navigation, overview, placeholders, Supabase client wiring, and domain status constants. Feature folders under `src/features/` should be created as phases land without relocating routes.

## Domain boundaries

Seven operational domains (A–G from master spec) map to phases:

| Domain | Phase | Primary modules |
|--------|-------|-----------------|
| Customers & demand | 01 | customers, fields, villages, enquiries |
| Resource orchestration | 02 | bookings, schedule, operators |
| Field operations | 03 | work-orders, active-jobs |
| Fleet & assets | 04 | fleet/* |
| Financial | 05 | finance/*, pricing |
| Control tower | 06 | control-tower, analytics |
| Integration | 07 | auth, settings, API, QA |

Cross-cutting: **organizations**, **users/roles**, **notifications**, **audit_events**, **service catalogue**.

## State machines (central)

Defined in code (`src/lib/domain/status.ts`) and enforced in DB (check constraints + transition functions where needed):

- **Booking:** enquiry → quoted → confirmed → queued → scheduled → in_service → completed | cancelled | no_show
- **Work order:** draft → scheduled → in_progress → completed | cancelled; branches: disputed acreage, idle time
- **Tool rental:** reserved → checked_out → returned | overdue; condition assessment gates deposit refund
- **Invoice:** draft → issued → partially_paid → paid | written_off
- **Maintenance:** scheduled → due → in_progress → completed

## Scheduling & conflicts

- **Authoritative reservation** rows for machine + operator time ranges (with buffer for travel).
- Allocation algorithm (Phase 02): deterministic fair queue by `queue_position` + priority rules (group contracts, combine season windows)—not AI in Phase 02.
- Rain reschedule: bulk shift with farmer notifications logged; releases and re-reserves slots transactionally.

## Financial integrity

- Money: PostgreSQL `numeric(12,2)`; rupee integers for UPI references as text metadata.
- GST: org-level tax profile; **farm hire services at 0% GST** for Dharti scenario (invoice lines store tax rate snapshot).
- Payments allocate to invoices; deferred harvest promises tracked as receivable schedules, not fake “paid”.

## Security model

- Multi-tenant ready: `organization_id` on all business tables.
- RLS policies: members read/write within org; role-based mutations (e.g. only accounts issues invoices).
- Audit: append-only `audit_events` for status and money changes.

## Intelligence & twin readiness (no implementation)

- Emit **domain events** (`booking.confirmed`, `work_order.completed`, `breakdown.reported`, `payment.recorded`) to `operational_events` for future Phase 08.
- Simulation runs (Phase 09) use separate `simulation_*` tables or tagged runs—never write to live schedules without explicit accept action.

### Phase 08 — Intelligence Layer (Deferred Architecture Plan)

> **Status: Deferred.** Do not implement or enable `/intelligence` in navigation until Phases 01–07 are accepted and operational.

| Capability | Planned Integration |
|------------|---------------------|
| Intake agent | Parse Hindi/English voice or text into draft `enquiries` / `service_requests` via application services (never raw SQL). |
| Missed-call enrichment | Score callback priority from customer history and seasonal demand. |
| Dispatch assist | Propose machine/implement/operator slots respecting `queue_position`, compatibility, and village travel buffers. |
| Rain replan | Propose bulk shifts; dispatcher must explicitly approve before calling `rescheduleForRain`. |
| Anomaly detection | Flag unusual fuel/acre variance and village receivable spikes. |
| Seasonal forecast | Demand bands per village/service from historical Kharif/Rabi bookings. |
| Partner capacity | Recommend external capacity providers when internal queue exceeds threshold days. |

**Safety guardrails (mandatory when implemented):**
- All agent mutations append to `audit_events` with `actor_type = 'agent'` using a scoped service account.
- Human-in-the-loop required for booking confirmation, schedule reservation commits, and pricing changes.
- Prompt-injection sanitization on raw farmer intake text and PII minimization in model context.
- Hallucinated acreage or ambiguous parsed requests route to a clerk review queue.

## Technology choices

| Concern | Choice |
|---------|--------|
| Web framework | Next.js 15 App Router |
| UI | shadcn/ui + Tailwind 4 + Motion |
| Data | Supabase PostgreSQL |
| Auth | Supabase Auth (email magic link / password for hackathon) |
| Tables/charts | TanStack Table, Recharts |
| Forms | React Hook Form + Zod |
| Maps (future) | MapLibre GL + PostGIS |

## Key ADRs (summary)

1. **Modular monolith** over microservices for hackathon velocity.
2. **Server-authoritative** scheduling and payments.
3. **Canonical acres** in DB; bigha stored as entered + factor snapshot per field record.
4. **Demo mode** flag when Supabase unavailable (`siteConfig.demoModeEnvKey`).
5. **Expo** consumes same Postgres via API; offline idempotency keys on mobile writes.

See also: `DATABASE_SCHEMA.md`, `DOMAIN_WORKFLOWS.md`, `API_CONTRACTS.md`.