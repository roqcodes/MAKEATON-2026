# AgriGrid ERP

Operational ERP for agricultural equipment rental businesses. Reference customer: **Dharti Agri Rentals** (~1,200 farmers, 40 villages near Indore).

Built with Next.js 15, TypeScript, Tailwind, shadcn/ui, and Supabase.

## Prerequisites

- **Node.js** 20+
- **pnpm** 9 (`corepack enable` recommended)
- **Supabase** project (optional for demo; overview works with development seed)

## Setup

```bash
cd agrigrid-erp
pnpm install
```

### Environment

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# Server-only (never expose to client):
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Optional: use static seed on overview when DB unavailable
NEXT_PUBLIC_AGRIGRID_DEMO_MODE=true
```

Copy from your Supabase dashboard → Project Settings → API.  
Do not commit `.env.local`. An `.env.example` will be added in Phase 07 integration.

### Database (when migrations are present)

```bash
# Install Supabase CLI, then from repo root:
supabase start
supabase db reset   # applies supabase/migrations + seed.sql
```

Generate types:

```bash
supabase gen types typescript --local > src/types/database.ts
```

> **Note:** If `supabase/migrations/` is not yet populated, follow `docs/DATABASE_SCHEMA.md` and technical lead migrations before feature phases.

## Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) → redirects to ERP. Start at **`/overview`** for the operations dashboard.

```bash
pnpm lint
pnpm build
```

Tests (Phase 07):

```bash
pnpm test
```

## Documentation

| Doc | Purpose |
|-----|---------|
| [AGENTS.md](./AGENTS.md) | Rules for developers and AI agents |
| [docs/PRODUCT_SCOPE.md](./docs/PRODUCT_SCOPE.md) | In/out of scope |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System design |
| [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) | UI tokens and components |
| [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Entity model → SQL migrations |
| [docs/DOMAIN_WORKFLOWS.md](./docs/DOMAIN_WORKFLOWS.md) | Dharti scenario flows |
| [docs/API_CONTRACTS.md](./docs/API_CONTRACTS.md) | Server actions & mobile API |
| [docs/REQUIREMENTS_MATRIX.md](./docs/REQUIREMENTS_MATRIX.md) | PDF traceability |
| [docs/TEAM_WORKFLOW.md](./docs/TEAM_WORKFLOW.md) | Parallel hackathon workflow |
| [docs/PROGRESS.md](./docs/PROGRESS.md) | Implementation status |
| [docs/prompts/](./docs/prompts/) | Phase implementation prompts |

## Parallel development

1. **Phase 00** (foundation) — delivered; see `docs/prompts/00_FOUNDATION.md`
2. Execute **`01_CUSTOMERS_AND_DEMAND`** through **`07_INTEGRATION_AND_QA`** per assigned developer
3. **08** intelligence and **09** digital twin are deferred plans only

## Repository layout

```text
src/app/(erp)/     # ERP routes
src/components/    # ui + erp + layout
src/lib/           # supabase, domain, services
supabase/          # config + migrations (when added)
docs/              # architecture and prompts
```

## Demo narrative (target)

Missed call → enquiry → booked seed drill in queue → scheduled with travel buffer → rain reschedule → work order with meter readings and farmer confirmation → invoice (GST 0% farm hire) → partial UPI + deferred harvest balance → village receivables on control tower.

## License

Private — MAKEATON 2026 hackathon project.