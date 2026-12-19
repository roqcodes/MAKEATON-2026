# Phase 08 — Intelligence Layer (DEFERRED)

> **Do not implement before Phases 01–07 are operational.** This document is an architecture and integration plan only—no fake AI in production UI.

## Phase objective (future)

Add **operational intelligence** on top of authoritative ERP data: multichannel conversational intake, structured extraction from calls/messages, disruption-aware replanning suggestions, anomaly detection, decision support, seasonal demand forecasting (where data allows), and collaborative capacity recommendations.

## Business context

Dharti staff cannot answer every farmer call at peak. Future agents should create **service requests** through application services—not raw SQL—when humans are unavailable. Optimization must respect **fair queues** and human approval for schedule changes.

## Dependencies

- Stable `operational_events` stream
- Completed booking/schedule/work-order APIs (Phases 02–03)
- Communication integration boundaries (Phase 07 stubs)
- Phase G external capacity tables (optional)

## Domain boundaries

**In scope (future):** `/intelligence` (currently disabled in nav), agent orchestration service, suggestion UI with accept/reject.

**Out of scope:** Replacing core ERP; autonomous payments; unsupervised schedule commits.

## Planned capabilities

| Capability | Description |
|------------|-------------|
| Intake agent | Parse Hindi/English voice/text → draft enquiry + service request |
| Missed-call enrichment | Callback priority scoring (rules + ML later) |
| Dispatch assist | Propose slot/machine given travel + queue rules |
| Rain replan | Suggest batch reschedule; human confirms |
| Anomaly detection | Unusual fuel/acre variance, overdue receivables spike |
| Forecast | Seasonal demand bands per village/service |
| Partner capacity | Suggest external machine when internal queue > N days |

## Data & events

Consume `operational_events` (`booking.confirmed`, `work_order.completed`, `breakdown.reported`, `payment.recorded`). Agent actions append `audit_events` with `actor_type = agent`.

## API & services (planned)

- `POST /api/intelligence/intake` — webhook from voice/STT pipeline
- `POST /api/intelligence/suggest-schedule` — returns options, no auto-commit
- `POST /api/intelligence/accept-suggestion` — dispatcher approves → calls Phase 02 allocate

All agents use service account with scoped permissions.

## Security

- Prompt injection defenses on intake text
- PII minimization in model context
- Human-in-the-loop for schedule and pricing changes

## Edge cases

- Agent hallucinates acreage → clerk review queue
- Conflicting agent and human booking → server rejects without approval

## Acceptance criteria (when implemented)

1. Agent-created enquiry never skips human confirm for booking.
2. Schedule suggestions never write reservations without accept action.
3. No UI claims “AI optimized” without working backend.

## Tests (future)

Golden transcripts for Hindi intake; suggestiondoes not violate conflict constraints.

## Exclusions (remain out)

- General-purpose farming advice chatbot
- Public marketplace listing

## Definition of done (future)

Intelligence routes enabled in nav; matrix R62–R63, R65 marked Done; `PRODUCT_SCOPE.md` updated.

## Documentation updates

`ARCHITECTURE.md` intelligence section; `API_CONTRACTS.md` agent endpoints.