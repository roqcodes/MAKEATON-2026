# AgriGrid — Team Workflow (4 developers / 24h hackathon)

## Roles

| Role | Responsibility |
|------|----------------|
| **Technical lead** | Migrations, RLS, types, `API_CONTRACTS.md`, merge conflicts on shared files |
| **ERP lead** | Domain services patterns, `components/erp`, cross-phase integration |
| **Feature devs (×2)** | Phase-owned UI + services per assignment |

## Branch naming

`feature/<phase>-<short-description>` — e.g. `feature/02-booking-queue`

## Parallel assignment (recommended)

| Developer | Primary prompt file |
|-----------|---------------------|
| Lead | Migrations + unblock all; Phase 07 integration |
| Dev 1 | `docs/prompts/01_CUSTOMERS_AND_DEMAND.md` |
| Dev 2 | `docs/prompts/02_RESOURCE_ORCHESTRATION.md` (after booking tables) |
| Dev 3 | `docs/prompts/04_FLEET_AND_ASSETS.md` |
| Rotate | 03 → 05 → 06 as dependencies clear |

## Merge order (dependency-aware)

1. Core migration `0001_init_org_auth.sql` (organizations, profiles, villages, farmers, fields)
2. Catalogue + bookings migration
3. Fleet + operators
4. Work orders + operational events
5. Finance tables
6. Feature PRs per phase

## Daily rhythm

1. Pull `main`; read `PROGRESS.md`.
2. Run `npm run lint` && `npm run build` before push.
3. Update `REQUIREMENTS_MATRIX.md` status for touched requirements.
4. Standup: blockers on schema, shared components, API contracts.

## PR checklist

- [ ] Scoped to one domain / phase where possible
- [ ] No schema change OR migration included + `DATABASE_SCHEMA.md` updated
- [ ] Uses shared UI; no new color hex
- [ ] Server-side mutations for booking/payment/schedule conflicts
- [ ] Loading / empty / error states on new lists
- [ ] Tests added or noted in PR if deferred
- [ ] `PROGRESS.md` updated

## Conflict hotspots (coordinate)

| File / area | Notes |
|-------------|-------|
| `supabase/migrations/*` | Serialize via lead |
| `src/lib/domain/status.ts` | Discuss enum additions |
| `src/config/navigation.ts` | Only enable routes when feature ships |
| `globals.css` | Token changes need ERP lead review |
| `package.json` | Lead approval for new deps |

## Communication channels (scenario)

- **Hindi booking SMS/WhatsApp:** copy templates in `docs/DOMAIN_WORKFLOWS.md`; implementation logs outbound messages in `communication_records` (manual send in Phase 01–02).

## Definition of merge-ready

Feature matches phase prompt acceptance criteria; demo narrative slice works with seed data; no secrets; build passes.

## Escalation

Schema disagreement → technical lead documents decision in `ARCHITECTURE.md` ADR section.

Rejected scope creep → update `PRODUCT_SCOPE.md` only with team agreement.