# Deferred capabilities

These stay out of primary navigation until the rental lifecycle persists end to end: enquiry or recorded booking → schedule → work order → measurements → invoice → payment → utilization and operator hours.

| Capability | Where it lives | Why it waits |
|---|---|---|
| AI intake and autonomous planning | `docs/prompts/08_INTELLIGENCE_LAYER.md` | Deterministic booking rules are enough for the current ERP |
| Digital twin simulation | `docs/prompts/09_DIGITAL_TWIN.md` | No operating dependency |
| External machinery marketplace and capacity exchange | Product scope G | Not required to run Dharti's own fleet |
| Predictive maintenance and satellite analytics | Phase 08 notes | Engine-hour schedules cover maintenance now |
| Embedded financing beyond EMI and subsidy tracking | `/finance/financing` already records obligations | No lender integration |
| Full general ledger, banking feeds, recruitment, appraisals | Out of problem statement | Finance and workforce stay operational |
| Live telephony and WhatsApp Business API | Enquiry channel is logged manually; webhook stubs remain | Do not present them as connected |
| Map dispatch (PostGIS) | Village coordinates exist for the old control tower | Optional after scheduling is persisted |
| Design-system showcase | `/dev/design-system` | Developer route only |

## Suggested order after this consolidation

1. Persist schedule reservations and conflict checks on recorded bookings.
2. Create work orders from those bookings and write meter, acre, fuel, and confirmation rows.
3. Issue invoices and payments from completed work orders, including harvest deferral.
4. Point fleet, tool rental, maintenance, and operator hours at the same records.
5. Drive Overview and Performance from those tables only.
