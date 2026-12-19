# AgriGrid — Requirements Traceability Matrix

Source: **Agri Equipment Rental Management System** problem statement (Dharti Agri Rentals PDF) + `PHASE 00.md` master foundation.

**Status values:** Not started | Scaffold | In progress | Done | Deferred

| ID | Requirement (PDF / scenario) | Domain | Phase | DB entities | Workflow | Acceptance criteria | Status |
|----|------------------------------|--------|-------|-------------|----------|---------------------|--------|
| R01 | Unified customer record (farmer + commercial) | A | 01 | customers | DOMAIN_WORKFLOWS §1 | CRUD, search, phone match | Done |
| R02 | Village registry (~40 villages) | A | 01 | villages | — | List/filter villages near Indore | Done |
| R03 | Field records with reusable history | A | 01 | fields | §1 | Fields linked to customer + village | Done |
| R04 | Bigha entry with district-specific conversion | A | 01 | fields, organization_settings | §1 | Store acres + bigha + factor snapshot | Done |
| R05 | Farmer groups / cooperative pricing | A | 01 | farmer_groups, group_pricing_agreements | §2 | Group rate applies on invoice | Done |
| R06 | Service catalogue (tractor, drill, combine, reaper, tools) | A | 01 | service_catalog_items | — | Admin services page lists SKUs | Done |
| R07 | Missed call capture | A | 01 | enquiries (missed_call) | §1 | Create enquiry from missed call channel | Done |
| R08 | Phone / walk-in enquiry logging | A | 01 | enquiries, communication_records | §1 | Log interactions | Done |
| R09 | Hindi booking confirmation message | A | 01, 02 | booking_confirmations | §1 | Template + logged send | Done |
| R10 | Service request from enquiry | A | 01 | service_requests | §1 | Convert enquiry pipeline | Done |
| R11 | Bookings lifecycle | B | 02 | bookings, booking_status_history | DOMAIN_WORKFLOWS | Full status machine | In progress |
| R12 | Fair transparent booking queue | B | 02 | bookings.queue_position | §2 | FIFO display + audit on reorder | In progress |
| R13 | Group pricing on booked service | B | 02, 05 | group_pricing_agreements | §2 | Quote reflects group rate | In progress |
| R14 | Resource compatibility (tractor + implement) | B | 02, 04 | machine_implement_compatibility | §3 | Invalid pairs blocked | In progress |
| R15 | Multi-resource single job | B | 02 | resource_reservations | §3 | Multiple reservations per booking | In progress |
| R16 | Travel time between villages | B | 02 | villages.travel_* | §3 | Buffer in schedule | In progress |
| R17 | Machine scheduling conflict prevention | B | 02 | resource_reservations | §3 | Conflict error on overlap | In progress |
| R18 | Operator scheduling conflict prevention | B | 02 | resource_reservations | §3 | Same as machines | In progress |
| R19 | Rain-related rescheduling | B | 02 | work_order_events | §4 | Bulk reschedule + release slots | In progress |
| R20 | Weather / disruption note on schedule | B | 02 | bookings, work_orders | §4 | Visible reason on calendar | In progress |
| R21 | Work orders from bookings | C | 03 | work_orders | §5 | Auto/manual creation on schedule | In progress |
| R22 | Operator assignments | C | 02, 03 | operators, work_orders | §5 | Operator on WO | In progress |
| R23 | Meter readings (hour meter) | C | 03 | meter_readings | §5 | Start/end on WO | In progress |
| R24 | Acres worked / billing measurement | C | 03 | job_measurements | §5 | Per-acre billing input | In progress |
| R25 | Disputed acreage & idle time | C | 03 | job_measurements | §5 | disputed flag + idle minutes | In progress |
| R26 | Diesel tracking by machine and job | C | 03, 05 | fuel_transactions | §5 | Liters linked to WO + machine | In progress |
| R27 | Farmer confirmation before billing | C | 03 | farmer_confirmations | §5 | Blocks invoice until confirmed | In progress |
| R28 | Completion evidence (photos) | C | 03 | job_evidence | §5 | Storage upload metadata | In progress |
| R29 | Straw reaper follow-up after harvest | C | 03 | straw_reaper_followups | §6 | Suggested booking from combine WO | In progress |
| R30 | Traceability booking → actual work | C | 03 | bookings, work_orders | §5 | Foreign keys + timeline UI | In progress |
| R31 | Machinery registry (8 tractors, etc.) | D | 04 | machines, implements | — | Fleet counts in seed | In progress |
| R32 | Small tools inventory | D | 04 | tools | §7 | Tool list | In progress |
| R33 | Tool checkout / return | D | 04 | tool_rentals | §7 | Checkout/return flow | In progress |
| R34 | Tool condition assessment | D | 04 | tool_condition_reports | §7 | On return | In progress |
| R35 | Deposits on tool rental | D | 04, 05 | deposits | §7 | Hold deposit amount | In progress |
| R36 | Damage deductions from deposit | D | 04, 05 | deposit_deductions | §7 | Partial forfeit | In progress |
| R37 | Overdue tool rentals | D | 04 | tool_rentals.overdue | §7 | Status + alert | In progress |
| R38 | Refunds of deposit balance | D | 05 | refunds | §7 | After deductions | In progress |
| R39 | Engine-hour-based maintenance | D | 04 | maintenance_schedules, meter_readings | §8 | Due when hours exceed interval | In progress |
| R40 | Maintenance work records | D | 04 | maintenance_work_orders | §8 | Complete service history | In progress |
| R41 | Breakdown incidents + notifications | D | 04 | breakdown_incidents, notifications | §8 | Mechanic alert | In progress |
| R42 | Spare parts stock & movements | D | 04 | spare_parts, inventory_movements | §9 | Consume on repair | In progress |
| R43 | Hourly / per-acre / daily pricing | E | 05 | rate_cards | §10 | Rate card admin | In progress |
| R44 | Invoicing from completed work | E | 05 | invoices, invoice_lines | §10 | Issue from WO | In progress |
| R45 | GST zero-rated on farm hire (scenario) | E | 05 | invoice_lines.tax_rate | §10 | Lines show 0% with snapshot | In progress |
| R46 | Cash and UPI payments | E | 05 | payments | §10 | Method recorded | In progress |
| R47 | Partial payments | E | 05 | payment_allocations | §10 | Partially_paid invoice | In progress |
| R48 | Deferred payment after harvest | E | 05 | deferred_payment_promises | §10 | Promise date + aging | In progress |
| R49 | Consolidated farmer statements / bills | E | 05 | invoices (multi-WO) | §10 | Statement groups by farmer/season | In progress |
| R50 | Operator compensation | E | 05 | operator_time_entries, operator_payouts | §11 | Hours → payout | In progress |
| R51 | Equipment EMI obligations | E | 05 | equipment_loans, loan_installments | §13 | Due installments | In progress |
| R52 | Subsidy tracking | E | 05 | subsidy_claims | §13 | Claim status | In progress |
| R53 | Machine-level profitability | F | 06 | analytics views | §12 | Revenue − cost per machine | Done |
| R54 | Village-level receivables | F | 06 | customer_balances by village | §12 | Outstanding by village | Done |
| R55 | Control tower / management KPIs | F | 06 | operational aggregates | — | Dashboard metrics | Done |
| R56 | Seasonal reporting (Kharif/Rabi) | F | 06 | — | — | Date filters | Done |
| R57 | WhatsApp intake (unified pipeline) | A | 07 | enquiries | §1 | Stub webhook → enquiry | In progress |
| R58 | Expo operator mobile sync API | C | 07 | API_CONTRACTS mobile | §5 | Contract + auth | In progress |
| R59 | Offline idempotency (mobile) | C | 07 | — | API sync policy | Duplicate POST safe | In progress |
| R60 | Auth, roles, RLS | All | 07 | organization_members | — | Login + role gates | In progress |
| R61 | Development seed (Dharti fictional) | All | 00, 07 | seed.sql | — | Demo narrative data | In progress |
| R62 | Multichannel AI intake | G | 08 | — | Deferred | — | Deferred |
| R63 | Schedule AI optimization | G | 08 | — | Deferred | — | Deferred |
| R64 | Digital twin simulation | G | 09 | simulation_* | Deferred | — | Deferred |
| R65 | External partner capacity | G | 08+ | external_capacity_providers | Deferred | — | Deferred |
| R66 | PostGIS / map dispatch | B | 07+ | villages geom | Enhancement | Map optional | Planned |
| R67 | Real telephony integration | A | 07+ | integrations | Stub only Phase 07 | — | In progress |
| R68 | Auditable operational history | All | 01–07 | audit_events | All transitions | Append-only audit | In progress |
| R69 | Multi-tenant org isolation | All | 07 | RLS | — | Cross-org leak impossible | In progress |
| R70 | Operations overview dashboard | F | 00 | dev seed | — | Overview page w/ seed metrics | Partial |

## Mandatory vs enhancement

| Class | IDs |
|-------|-----|
| **Mandatory (demo)** | R01–R55, R68, R70 |
| **Phase 07 integration** | R56–R61, R67, R69 |
| **Deferred** | R62–R65 |
| **Enhancement** | R66 |

## Core ERP consolidation (19 Dec 2026)

Navigation is Overview, Customers, Bookings, Operations, Fleet, Workforce, Finance, Settings. R62–R65 stay **Deferred** and are not in the menu. R55 control tower is consolidated into `/overview` plus `/analytics` (Performance).

| ID | Verification after consolidation | Blocker |
|----|----------------------------------|---------|
| R01–R10, R06 | Implemented on Supabase for customers, fields, villages, groups, catalogue, enquiries | Enquiry conversion creates a draft booking; the bookings screen records quotes directly |
| R11 | Recorded bookings persist as `quoted` | Confirm, queue, schedule, and cancel still run in the dispatch session |
| R12–R20 | Dispatch session only | Not written to `bookings` / `booking_resources` |
| R21–R30 | Operations screens | Session store, not work-order tables |
| R31–R42 | Fleet screens | Session store |
| R43–R52 | Finance screens | Session store; not generated from a recorded booking |
| R53–R56 | Performance page | Figures follow the session store, while Overview reads the database |
| R62–R65 | Deferred | Hidden from navigation |

Do not mark R11–R52 Done until the persisted path is exercised.

## Update log

| Date | Author | Change |
|------|--------|--------|
| Phase 00 doc pass | Tech lead | Initial matrix from PDF + foundation spec |
| 19 Dec 2026 | Core ERP consolidation | Nav reduction, control-tower redirect, recorded bookings, verification notes |

When implementing, change **Status** only after acceptance criteria pass (not for placeholders alone).