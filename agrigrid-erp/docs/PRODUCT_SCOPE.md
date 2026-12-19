# AgriGrid — Product Scope

Primary navigation is eight domains: Overview, Customers, Bookings, Operations, Fleet, Workforce, Finance, and Settings. Intelligence and digital twin are deferred (`docs/FUTURE_ROADMAP.md`). Audit: `docs/CORE_ERP_AUDIT.md`.

## Vision

AgriGrid is the digital operating system for agricultural machinery rental businesses. It unifies the lifecycle from the first farmer enquiry (phone, WhatsApp, or staff entry) through scheduling, field execution, asset care, and settlement—including deferred post-harvest payments and village-level receivables.

**Primary reference customer:** Dharti Agri Rentals (Indore region) — ~1,200 farmers across 40 villages, 8 tractors, 5 seed drills, 2 combine harvesters, 2 straw reapers, small tools, 10 operators.

AgriGrid is **not** a generic farming app, public machinery marketplace, or standalone AI chatbot. AI intelligence, partner capacity sharing, and digital twins are **enhancements on top of** a complete operational ERP.

## In scope (hackathon / Phase 01–07)

| Domain | Capability summary |
|--------|---------------------|
| **A. Customers & demand** | Farmers, commercial customers, villages, fields, groups/co-ops, enquiries (missed calls), service requests, bookings, Hindi confirmation templates, bigha→acre |
| **B. Resource orchestration** | Fleet + operator scheduling, compatibility, multi-asset jobs, travel time, fair queues, group pricing, conflicts, rain reschedule |
| **C. Field operations** | Work orders, assignments, meter readings, disputed acreage, diesel by job, farmer confirmation, evidence, straw-reaper follow-up |
| **D. Fleet & assets** | Machinery, tools, checkout/return, condition, deposits, overdue, engine-hour maintenance, spare parts, breakdowns |
| **E. Finance** | Hourly / per-acre / daily pricing, invoices (GST **zero-rated on farm hire** per scenario), cash/UPI/partial/deferred harvest pay, consolidated bills, operator pay, EMI, subsidy, machine P&L, village receivables |
| **F. Control tower** | Utilization, bottlenecks, seasonal KPIs, receivables by village, machine profitability views |
| **G. Collaborative capacity** | **Architecture hooks only** in Phase 01–07; no hard dependency on external fleets |

## Out of scope (Phase 01–07)

- Live telephony, WhatsApp Business API automation, autonomous AI agents (boundaries only in Phase 07)
- Full Expo offline sync engine (contracts documented; mobile app separate repo)
- Production multi-tenant billing, marketplace listing, crop advisory
- Phases **08** (intelligence layer) and **09** (digital twin) — documented as deferred plans
- Fake “working” AI predictions or digital-twin claims in the UI

## Personas

| Persona | Needs |
|---------|--------|
| **Office coordinator** | Intake enquiries, confirm bookings in Hindi, manage queue fairness, reschedule for rain |
| **Dispatcher** | Conflict-free schedule with travel buffers, assign operators/machines |
| **Operator** (future Expo) | Job list, readings, fuel, completion, farmer sign-off |
| **Mechanic / yard** | Maintenance due by engine hours, breakdown alerts, spare parts |
| **Accounts** | Invoices, deferred harvest payments, village dues, GST treatment, operator payouts |
| **Owner / manager** | Control tower, machine profitability, subsidy/EMI tracking |

## Success criteria (demo)

1. End-to-end narrative: enquiry → booked → scheduled → work order → completed with farmer confirmation → invoice → partial/deferred payment recorded.
2. At least one exemplar each for: missed call, queue position, rain reschedule, disputed acreage, tool rental with deposit, engine-hour maintenance alert, straw-reaper follow-up booking, consolidated farmer statement, village receivables slice.
3. Clear UI distinction between **implemented** features and **planned** (Intelligence, Digital twin).
4. Four developers can merge in parallel without schema or design-system conflicts (see `TEAM_WORKFLOW.md`).

## Related documents

- `ARCHITECTURE.md` — technical structure
- `REQUIREMENTS_MATRIX.md` — PDF traceability
- `docs/prompts/` — per-phase implementation prompts
- `PROGRESS.md` — live implementation status