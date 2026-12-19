# AGRIGRID — PHASE 00: MASTER FOUNDATION PROMPT

## 1. Role and objective

Act as a senior software architect, enterprise product designer, database engineer and technical lead.

We are developing **AgriGrid**, an intelligent agricultural equipment rental and operations management ERP.

The project is being developed by four developers during a 24-hour competitive hackathon. The application must demonstrate exceptional product design, functional completeness, engineering consistency and a clear foundation for subsequent AI-driven operational intelligence.

Your immediate responsibility is to establish the complete technical, architectural and visual foundation of the ERP, along with a structured repository-based development plan that allows multiple developers and AI coding agents to work in parallel.

Do not attempt to implement the entire ERP in this phase.

## 2. Product context

AgriGrid is the digital operating system for agricultural machinery rental businesses.

The primary customer is Dharti Agri Rentals, an agricultural equipment rental company serving approximately 1,200 farmers across 40 villages near Indore.

The business operates:

- 8 tractors.
- 5 seed drills.
- 2 combine harvesters.
- 2 straw reapers.
- A collection of small agricultural tools.
- 10 operators.

The business currently depends on telephone calls, WhatsApp messages, paper schedules, manual equipment records and handwritten credit books.

AgriGrid must unify the entire business lifecycle, from the first farmer enquiry to the final payment after harvest.

The product must remain an agricultural rental ERP first. AI intelligence, collaborative capacity sharing and digital twins are enhancements built upon the operational foundation.

It must not become a generic farming application, public machinery marketplace or standalone AI chatbot.

Treat the attached Agri Equipment Rental Management System PDF as the authoritative source of business requirements. Read the entire document before implementation.

## 3. Product architecture

Organize the ERP into the following interconnected business domains:

### A. Customer and demand management

Manage farmers, agricultural fields, villages, farmer groups, cooperatives, customer relationships, enquiries, service requests and bookings.

Support both individual farmers and larger commercial agricultural customers through a consistent customer model.

Maintain reusable field records, agricultural context and service history.

Support region-specific land measurement units, including configurable bigha-to-acre conversions.

### B. Resource orchestration

Manage the coordination of machinery, implements, operators, service locations, availability, scheduling and customer commitments.

The architecture must support:

- Resource compatibility.
- Multiple resources required by a single job.
- Travel time between villages.
- Fair and transparent booking queues.
- Operator availability.
- Weather-related rescheduling.
- Group service agreements.
- Conflict-free allocations.
- Future external partner capacity.

Do not implement advanced AI optimization in Phase 00. Establish the data model and service boundaries necessary for it.

### C. Field operations

Manage the execution lifecycle of operator-assisted agricultural services.

Connect work orders, assignments, actual service delivery, equipment usage, recorded measurements, completion evidence, farmer confirmation, fuel consumption and billing.

Maintain traceability between the original booking and actual work performed.

Support subsequent integration with an offline-capable Expo operator application.

### D. Fleet and asset management

Manage machinery, implements, small tools, asset availability, equipment condition, maintenance schedules, spare parts, breakdowns and asset usage history.

Support both operator-assisted services and independent tool rentals.

The system must account for checkout, return, condition assessment, deposits, damage deductions, overdue rentals and refunds.

Maintain engine-hour-based maintenance records and equipment service history.

Support linked agricultural operations, including straw-reaper services following harvest.

### E. Financial and commercial management

Connect operational transactions to invoices, payments, receivables, deposits, expenses, operator compensation, machinery financing obligations and subsidy tracking.

Support hourly, per-acre and daily pricing models.

Account for cash payments, UPI payment records, partial payments and deferred payments after harvest.

Maintain consolidated farmer statements, machine-level operating costs, village-level outstanding dues and seasonal financial performance.

Use configurable tax treatment. For the supplied farm-hire scenario, apply the GST treatment specified in the problem statement.

Do not hardcode universal tax exemptions for every possible service.

### F. Business intelligence and control tower

Provide management visibility into demand, active operations, resource utilization, financial performance, operational bottlenecks and business health.

Support reporting across daily, weekly, monthly and seasonal time periods.

This domain will subsequently become the foundation for operational intelligence, simulations and digital twins.

### G. Collaborative capacity management

Prepare extensible architectural boundaries for external rental partners, machinery owners and cooperative fleets.

Internal fleet management must remain fully functional without external providers.

External capacity sharing is a secondary enhancement, not a dependency of the core ERP.

## 4. Technology stack

Use:

- Next.js with App Router.
- TypeScript with strict mode.
- Tailwind CSS.
- shadcn/ui and Radix primitives.
- Motion for animations.
- Lucide icons.
- Recharts for charts.
- TanStack Table for advanced data tables.
- TanStack Query where client-side server-state management is justified.
- React Hook Form and Zod.
- Supabase PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Supabase Realtime where appropriate.
- PostGIS for future geospatial capabilities.
- MapLibre GL for future map interfaces.

Use pnpm and commit the lockfile.

Choose mutually compatible stable package versions and document them.

Do not introduce redundant libraries, alternative component systems or unnecessary infrastructure.

The mobile application is being developed separately using React Native and Expo. Both applications must share the same authoritative backend and compatible domain contracts.

## 5. Architectural principles

Implement a modular monolith with clear domain boundaries.

Do not introduce microservices during the initial development phase.

Separate:

- Presentation.
- Application services.
- Domain logic.
- Data access.
- Validation.
- External integrations.

Prefer server components where appropriate. Use client components for genuinely interactive functionality.

Keep business logic independent of React components.

Use server-side transactional operations or PostgreSQL functions for workflows requiring atomicity.

Do not allow the browser to independently perform financially sensitive or conflict-prone multi-step mutations.

Centralize validation and error handling.

Use explicit, predictable state transitions for bookings, work orders, equipment rentals, maintenance records and invoices.

Maintain an auditable operational history.

Design for multi-tenant SaaS, but provide a simple single-organization experience for the hackathon demonstration.

## 6. Database foundation

Design and document the complete core relational data model before implementing feature pages.

The schema must cover the following entity groups:

- Organizations, users, memberships and roles.
- Farmers, commercial customers, villages, fields and farmer groups.
- Enquiries, service requests and communication records.
- Service catalogues, pricing agreements and bookings.
- Machinery, implements, tools and resource compatibility.
- Operators, availability and assignments.
- Work orders, job events and completion records.
- Meter readings, field measurements, evidence and farmer confirmations.
- Fuel transactions and operational expenses.
- Tool rental checkout, return and condition records.
- Maintenance schedules, service records and breakdown incidents.
- Spare parts and inventory movements.
- Invoices, invoice items, payments and receivables.
- Deposits, deductions and refunds.
- Operator work hours and compensation records.
- Equipment loans, EMI obligations and subsidy claims.
- Notifications and audit events.
- Optional external capacity providers.

Normalize the database appropriately.

Use UUID identifiers, consistent naming conventions, foreign keys, indexes, constraints and explicit timestamps.

Use suitable fixed-precision numeric types for money and measurements. Never use floating-point arithmetic for financial settlement.

Store canonical land measurements in acres or another explicitly documented canonical unit, while retaining original entered measurements and conversion context.

Store timestamps consistently and display them using the organization's configured timezone.

Establish database-level safeguards against conflicting resource reservations.

Use organization-level isolation and Row Level Security policies.

Never expose Supabase service-role credentials to client applications.

Create version-controlled SQL migrations.

Generate or establish a reproducible mechanism for generating TypeScript database types.

Provide a realistic development seed dataset based on the Dharti scenario, with clearly fictional farmer identities and transactions.

## 7. Offline-first and mobile integration readiness

Supabase PostgreSQL is the authoritative central database.

The Expo application will use SQLite for supported offline workflows.

Design mobile-compatible API contracts and synchronization boundaries for:

- Assigned jobs.
- Farmer and field records relevant to the operator.
- Job progress.
- Meter readings.
- Fuel records.
- Completion evidence.
- Farmer confirmation.

Use client-generated identifiers, idempotency keys and versioning where appropriate.

Document synchronization conflict policies.

Offline submissions must not be interpreted as centrally confirmed resource reservations.

The server remains authoritative for scheduling conflicts, financial settlement and access control.

Do not claim that Supabase Realtime provides automatic offline synchronization.

Do not implement a complete offline synchronization engine in this phase.

## 8. Communication architecture

The future system will accept farmer requests through three primary channels:

1. Telephone calls for farmers using basic or keypad phones.
2. WhatsApp messages and voice notes for smartphone users.
3. Expo mobile application for digitally comfortable farmers and commercial customers.

All channels must feed into one unified customer and service-request pipeline.

Human service personnel will handle communication when available. Agentic AI will provide fallback assistance when personnel are unavailable.

Prepare integration boundaries for telephony, WhatsApp and AI agents.

Do not implement real telephony, WhatsApp automation or autonomous agents in Phase 00.

Future AI agents must use authorized application services rather than unrestricted database access.

## 9. Design philosophy

The ERP must have an exceptional, polished enterprise-grade interface.

Design inspiration:

- Linear: hierarchy, interaction quality and information density.
- Stripe: financial dashboards and data presentation.
- Vercel: typography, simplicity and component consistency.
- Samsara: fleet operations and geospatial visualization.
- Modern agricultural operations software: domain-specific information architecture.

Do not directly clone any product.

Avoid generic AI-generated SaaS aesthetics.

Avoid excessive gradients, oversized cards, unnecessary whitespace, excessive rounded containers, decorative emojis and agricultural clichés.

The interface should feel like a serious operational control system used by a modern machinery rental company.

### Visual identity

Use a restrained, agricultural-inspired palette.

Suggested starting tokens:

- Primary forest green: #164E3C.
- Canvas: #F6F7F4.
- Surface: #FFFFFF.
- Primary text: #18241E.
- Warning accent: #D99B45.

Define accessible semantic tokens for success, warning, danger, information, muted content, borders, selection and focus.

Use Geist or an equivalent high-quality sans-serif typeface.

Use tabular numerals for operational metrics and financial values.

Establish consistent spacing, typography, border radii, shadows and density.

Implement the visual system through semantic CSS variables and Tailwind tokens rather than scattered hardcoded colors.

Prioritize a polished light theme. Prepare semantic tokens for future dark-mode support without spending excessive time implementing both themes.

### Interaction and animation

Use Motion to implement meaningful, subtle animations.

Include:

- Smooth navigation transitions.
- Expandable panels.
- Animated operational metrics where appropriate.
- Contextual status transitions.
- Progressive chart rendering.
- Loading skeletons.
- Responsive drawers and dialogs.
- Interactive timeline transitions.
- Clear feedback for successful and failed actions.

Animations should generally remain between 120 and 250 milliseconds unless a specific visualization requires otherwise.

Respect reduced-motion preferences.

Avoid animation that delays repetitive administrative workflows.

### Application shell

Build a complete, reusable ERP application shell containing:

- Collapsible sidebar.
- Organization context.
- Contextual page headers.
- Breadcrumbs.
- Global search or command-palette foundation.
- Notification entry point.
- User profile menu.
- Consistent content containers.
- Responsive navigation.
- Shared loading and error boundaries.

The application should be optimized for desktop ERP usage while remaining usable on tablets and smaller screens.

## 10. Shared component system

Create reusable components before individual developers begin building feature pages.

Include foundations for:

- Page headers.
- Section headers.
- Metric cards.
- Status indicators.
- Data tables.
- Search and filter bars.
- Date range selectors.
- Empty states.
- Loading skeletons.
- Error states.
- Confirmation dialogs.
- Detail drawers.
- Form layouts.
- Entity selectors.
- Activity timelines.
- Financial summaries.
- Chart containers.
- Map containers.
- Permission-aware actions.

Create consistent variants for status, size, density and interaction state.

All developers must reuse these components.

Do not allow feature pages to redefine their own button styles, card systems, typography or status colors.

Provide a development-only component showcase route that demonstrates the shared design system.

## 11. Information architecture

Create the navigation structure and route scaffolding for:

### Overview

- Operations overview.
- Management control tower.

### Customers and demand

- Farmers and customers.
- Fields.
- Villages and groups.
- Enquiries.
- Bookings.

### Operations

- Schedule and dispatch.
- Work orders.
- Operators.
- Active jobs.

### Fleet and assets

- Machinery and implements.
- Small tools.
- Tool rentals.
- Maintenance.
- Breakdowns.
- Spare parts.

### Finance

- Invoices.
- Payments and receivables.
- Deposits and refunds.
- Expenses and fuel.
- Operator compensation.
- Equipment financing and subsidies.

### Intelligence

- Operational analytics.
- Future AI intelligence.
- Future digital twin.

### Administration

- Users and permissions.
- Service catalogue.
- Pricing.
- Organization settings.

Group navigation logically to avoid an excessively long sidebar.

Future modules must be clearly identified as planned, not represented as completed functionality.

## 12. Repository structure

Establish a maintainable repository structure similar to:

```text
agrigrid-erp/
  AGENTS.md
  README.md
  .env.example
  docs/
    PRODUCT_SCOPE.md
    ARCHITECTURE.md
    DESIGN_SYSTEM.md
    DATABASE_SCHEMA.md
    DOMAIN_WORKFLOWS.md
    API_CONTRACTS.md
    REQUIREMENTS_MATRIX.md
    TEAM_WORKFLOW.md
    PROGRESS.md
    prompts/
      00_FOUNDATION.md
      01_CUSTOMERS_AND_DEMAND.md
      02_RESOURCE_ORCHESTRATION.md
      03_FIELD_OPERATIONS.md
      04_FLEET_AND_ASSETS.md
      05_FINANCIAL_MANAGEMENT.md
      06_CONTROL_TOWER.md
      07_INTEGRATION_AND_QA.md
      08_INTELLIGENCE_LAYER.md
      09_DIGITAL_TWIN.md
  src/
    app/
      (auth)/
      (erp)/
      api/
    components/
      ui/
      erp/
      layout/
      charts/
      maps/
    features/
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
      utils/
    hooks/
    types/
    config/
  supabase/
    migrations/
    seed.sql
  tests/
```

Adjust this structure only where there is a clear technical justification.

Document architectural decisions.

## 13. Development prompt generation

Create detailed, self-contained Markdown implementation prompts for every development phase.

Each prompt must include:

- Phase objective.
- Relevant business context.
- Dependencies and prerequisites.
- Assigned domain boundaries.
- Required functionality.
- Relevant database entities.
- Business rules and state transitions.
- Routes and expected interfaces.
- Shared component requirements.
- API and service requirements.
- Loading, empty and error states.
- Security considerations.
- Edge cases.
- Acceptance criteria.
- Required tests.
- Explicit exclusions.
- Definition of done.
- Documentation updates.

Each prompt must instruct subsequent coding agents to inspect the existing repository before modifying it.

Agents must not overwrite working functionality or introduce incompatible architectural patterns.

The phase prompts must collectively cover every requirement in the original PDF.

Phases 08 and 09 should be documented as deferred architecture and integration plans. Do not implement them before the core ERP is operational.

## 14. Requirements traceability

Create `docs/REQUIREMENTS_MATRIX.md`.

Extract all explicit requirements from the supplied problem statement and map each requirement to:

- Original scenario.
- Responsible business domain.
- Implementation phase.
- Database entities.
- Expected workflow.
- Acceptance criteria.
- Implementation status.

Pay particular attention to requirements that are easily overlooked:

- Missed-call capture.
- Hindi booking confirmations.
- District-specific bigha conversion.
- Fair booking queues.
- Farmer-group pricing.
- Travel time between villages.
- Machine and operator scheduling conflicts.
- Rain-related rescheduling.
- Disputed acreage and idle time.
- Meter readings and farmer confirmation.
- Diesel tracking by machine and job.
- Tool condition and overdue returns.
- Deposit deductions and refunds.
- Engine-hour-based maintenance.
- Spare-part availability.
- Breakdown notifications.
- Straw-reaper follow-up bookings.
- Deferred harvest payments.
- Consolidated farmer bills.
- Operator compensation.
- EMI obligations.
- Subsidy tracking.
- Machine profitability.
- Village-level receivables.

Distinguish mandatory requirements from proposed product enhancements.

Do not mark requirements as completed merely because a route, placeholder or database table exists.

## 15. Parallel development rules

Create `AGENTS.md` and `docs/TEAM_WORKFLOW.md` as authoritative engineering instructions.

The technical lead owns shared architecture, database migrations, mobile integration contracts and AI integration.

The ERP lead owns core ERP business logic and integration.

Other contributors work within assigned feature domains and page-level interfaces.

Enforce the following:

- No independent database schema changes.
- No unapproved dependencies.
- No replacement of shared UI components.
- No duplicated domain logic.
- No hardcoded production data.
- No direct modifications to unrelated feature domains.
- No breaking changes to shared contracts without approval.
- No unnecessary repository-wide refactoring.
- No commits containing secrets.

Use short-lived feature branches.

Document ownership of shared files.

Require contributors to run linting, type checking and relevant tests before merging.

Maintain `docs/PROGRESS.md` with accurate implementation status, blockers and remaining work.

## 16. AI intelligence and digital twin readiness

The future intelligence layer will support:

- Multichannel conversational intake.
- Structured service-request extraction.
- Resource optimization.
- Disruption-aware replanning.
- Operational anomaly detection.
- Business decision support.
- Seasonal demand forecasting where data permits.
- Collaborative capacity recommendations.

The future digital twin will represent the operational state of the rental business, including machinery, operators, fields, work orders, schedules, maintenance and financial consequences.

Prepare stable domain interfaces, operational event records and simulation-friendly data models.

Future simulations must be isolated from live operational records.

Do not allow simulation results to directly modify production schedules without explicit approval.

Do not implement fake predictive intelligence, unsupported digital-twin claims or placeholder AI functionality presented as working.

## 17. Phase 00 implementation deliverables

Implement only the following in the current phase:

1. Initialize the Next.js repository and configure the approved stack.
2. Establish the complete repository structure.
3. Configure the shared design system.
4. Implement the ERP application shell.
5. Implement reusable UI foundations and component showcase.
6. Configure Supabase clients, authentication and environment handling.
7. Establish the reviewed database schema, migrations and development seed data.
8. Establish core domain types, validation conventions and service interfaces.
9. Scaffold the ERP navigation and routes.
10. Implement a polished overview dashboard using clearly identified development data or connected seed data.
11. Create the complete architecture and product documentation.
12. Generate all subsequent phase implementation prompts.
13. Generate the requirements traceability matrix.
14. Establish linting, formatting, type checking and testing conventions.
15. Verify that the application starts and builds successfully.

Do not implement all feature workflows during Phase 00.

Do not spend excessive time polishing placeholder pages.

Prioritize the shared foundation and a high-quality representative overview page that establishes the visual standard for every subsequent developer.

## 18. Quality requirements

The repository must:

- Be runnable by another developer using the README.
- Include an accurate `.env.example`.
- Contain no committed credentials.
- Use consistent naming and architecture.
- Pass TypeScript checks.
- Pass configured linting.
- Build successfully.
- Include basic smoke tests.
- Clearly distinguish working functionality from planned functionality.
- Support parallel development without unnecessary file conflicts.

If external credentials or infrastructure are unavailable, document the blocker and provide a clearly identified development fallback.

Never claim an integration or test has succeeded if it has not been executed.

## 19. Execution instructions

First inspect the supplied problem statement and existing repository.

Then establish the architecture, design system and database model.

Implement the Phase 00 foundation and generate the subsequent development prompts.

Make reasonable decisions autonomously where they do not affect fundamental product scope or shared contracts.

Do not stop after merely proposing a plan. Execute the foundation implementation.

At completion, provide:

- What was implemented.
- Repository structure.
- Architectural decisions and their justification.
- Database setup instructions.
- Commands required to run the project.
- Verification results.
- Known limitations and blockers.
- Recommended parallel development order.
- The exact next prompt files that each developer should execute.

The final result should be a professional, coherent ERP foundation that four developers can immediately build upon without independently reinventing its architecture or visual identity.