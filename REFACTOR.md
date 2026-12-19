# AgriGrid — Core ERP Consolidation and Functional Refactor

## 1. Role and objective

Act as a principal software architect, senior product engineer, ERP domain specialist and UX architect.

Conduct a comprehensive audit of the existing AgriGrid application and subsequently refactor it into a focused, coherent, fully functional agricultural equipment rental ERP.

The application has suffered from premature feature expansion, unnecessary architectural complexity, fragmented workflows, inconsistent interfaces and excessive functionality that does not contribute to the immediate product objective.

We currently have too many partially implemented features instead of a smaller number of complete, reliable business workflows.

Your responsibility is to correct this.

The immediate objective is to deliver a Minimum Complete Product: a presentable, reliable and visually consistent ERP that supports the complete operational lifecycle of an agricultural equipment rental business.

Do not introduce new ambitious features during this refactor.

Prioritize functional completeness, simplicity, usability, consistency and reliability.

## 2. Authoritative product scope

Read the original Agri Equipment Rental Management System problem statement in its entirety.

Treat it as the authoritative source of mandatory business requirements.

AgriGrid is primarily an agricultural machinery rental ERP for businesses such as Dharti Agri Rentals.

The product must manage the complete lifecycle from a farmer's initial enquiry to the final payment after harvest.

The application is not currently intended to be:

- A comprehensive farm management platform.
- A public machinery marketplace.
- An autonomous AI operating system.
- A full-scale accounting suite.
- A comprehensive HRMS.
- A digital-twin platform.
- An advanced agricultural intelligence platform.

These may become future extensions after the core ERP is complete.

Existing documentation may contain ambitious features and architectural requirements from previous development phases. Where those instructions conflict with this consolidation objective, this prompt takes precedence, except for mandatory requirements in the original problem statement.

## 3. Full application audit

Before modifying the application, inspect the complete repository.

Review:

- All existing routes and pages.
- Application navigation.
- Shared components.
- Database schema and migrations.
- Authentication and permissions.
- API routes and application services.
- Existing business logic.
- Forms and validation.
- Data-fetching and mutation patterns.
- Existing tests.
- Product and architecture documentation.
- Previous development prompts.
- Requirements traceability matrix.
- Existing mobile application integration contracts.

Run the application and inspect rendered interfaces where browser tooling is available.

Identify:

- Features that are genuinely functional.
- Features that are partially implemented.
- Features that exist only as placeholders.
- Duplicate functionality.
- Redundant pages.
- Unnecessary navigation items.
- Unused components.
- Overengineered abstractions.
- Unnecessary dependencies.
- Disconnected workflows.
- Broken or nonfunctional controls.
- Hardcoded operational data.
- Missing core business functionality.
- Inconsistent business rules.
- Incorrect or misleading financial calculations.
- Frontend and backend integration failures.

Do not assume that a feature works merely because a page, database table or API route exists.

Trace the actual data flow and verify whether the complete operation can be performed successfully.

## 4. Feature classification and scope reduction

Classify every existing feature into one of the following categories:

### KEEP

Essential functionality that directly supports the original problem statement or a necessary core ERP workflow.

Preserve and complete it.

### CONSOLIDATE

Useful functionality that currently exists as an unnecessarily independent module, page or duplicated implementation.

Merge it into the appropriate core domain.

### DEFER

Potentially valuable functionality that is not required for the immediate complete ERP.

Remove it from active navigation and user-facing workflows. Preserve reusable implementation where appropriate without allowing it to complicate the current application.

### REMOVE

Unused, redundant, misleading, broken or irrelevant functionality that provides no meaningful value to the current product.

Remove verified dead code and unnecessary dependencies safely.

### FIX

Mandatory functionality that is missing, incomplete, disconnected or unreliable.

Prioritize its completion.

Create a concise `docs/CORE_ERP_AUDIT.md` containing:

- Existing feature or route.
- Current implementation status.
- Classification.
- Reason for classification.
- Required action.
- Priority.
- Dependencies.

Do not spend excessive time producing documentation. Proceed with implementation after establishing the audit.

Do not destructively remove database tables, migrations, existing records or externally consumed APIs without verifying dependencies and obtaining explicit approval for destructive changes.

## 5. Simplified information architecture

Reorganize the ERP around eight primary navigation domains.

### 1. Overview

A concise management dashboard providing:

- Current operational status.
- Today's scheduled work.
- Pending bookings.
- Fleet availability.
- Outstanding payments.
- Important maintenance and breakdown alerts.
- Relevant business performance.

Consolidate redundant overview and control-tower pages where they serve overlapping purposes.

Do not maintain multiple dashboards simply because they were introduced during earlier phases.

### 2. Customers

Manage:

- Farmers and agricultural customers.
- Agricultural fields.
- Villages.
- Farmer groups.
- Customer service history.

Farmers and fields must be easy to create, edit, search, inspect and associate with bookings.

Use customer detail pages and contextual tabs to organize related information.

Support reusable field records and region-specific land measurement conversion.

Avoid unnecessary CRM complexity.

### 3. Bookings

Manage the complete booking lifecycle:

- Enquiry capture.
- Customer and field selection.
- Service selection.
- Required dates.
- Pricing.
- Booking confirmation.
- Queue management.
- Resource scheduling.
- Assignment.
- Rescheduling.
- Cancellation.

Support enquiries received through phone calls, WhatsApp and the mobile application using a unified request model.

For the current ERP, prioritize reliable manual enquiry capture and channel attribution.

Preserve the necessary integration contracts for missed-call capture, Hindi confirmations and external communication channels.

Do not present unconnected telephony or messaging integrations as working.

The system must prevent conflicting machinery and operator assignments.

Support machinery and implement compatibility, travel-time considerations, fair booking order, group pricing and weather-related rescheduling.

Use deterministic business rules rather than introducing advanced AI scheduling at this stage.

### 4. Operations

Manage the actual execution of agricultural services.

Support:

- Work orders.
- Assigned machinery and operators.
- Scheduled and active jobs.
- Job commencement.
- Progress recording.
- Meter readings.
- Actual acreage.
- Working and idle time.
- Fuel consumption.
- Completion evidence.
- Farmer confirmation.
- Service completion.
- Dispute handling.

Ensure completed jobs produce the operational records necessary for accurate billing, equipment utilization and operator compensation.

Preserve integration readiness for the Expo operator application.

### 5. Fleet and Equipment

Manage:

- Tractors.
- Harvesters.
- Implements.
- Small tools.
- Equipment availability.
- Equipment condition.
- Usage history.
- Maintenance.
- Breakdowns.
- Essential spare-parts inventory.

Support the two distinct rental models:

A. Operator-assisted agricultural services.

B. Independent small-tool rentals.

For small-tool rentals, implement checkout, return, condition recording, deposits, overdue charges, damage deductions and refunds.

For machinery maintenance, implement engine-hour-based service schedules, service records, breakdown reporting, mechanic notification records and affected-booking visibility.

Support linked straw-reaper bookings following harvesting.

Keep spare-parts management simple and operationally relevant.

Do not introduce a comprehensive procurement or warehouse management system.

### 6. HR and Workforce

Manage the workforce required to operate the rental business.

Include:

- Staff and operator profiles.
- Roles.
- Operator availability.
- Leave or unavailability.
- Work assignments.
- Recorded working hours.
- Wage rates.
- Compensation records.

Connect operator assignments and completed jobs with work-hour and compensation calculations.

Maintain clear visibility of available and unavailable operators.

Do not introduce recruitment, performance appraisal, employee engagement, complex payroll taxation or other unrelated HRMS functionality.

### 7. Finance

Manage the financial lifecycle of the rental business.

Include:

- Invoices.
- Invoice line items.
- Payments.
- Partial payments.
- Outstanding dues.
- Deferred harvest payments.
- Farmer statements.
- Deposits and refunds.
- Fuel and operational expenses.
- Operator compensation.
- Machinery EMI obligations.
- Subsidy claim tracking.
- Basic machine-level profitability.
- Village-level receivables.

Support the hourly, per-acre and daily pricing models specified in the problem statement.

Generate invoices from verified operational records and agreed pricing.

Support cash and UPI payment records.

Use accurate monetary calculations and configurable tax treatment consistent with the supplied farm-hire scenario.

Distinguish revenue, collected cash, outstanding receivables, deposits and expenses correctly.

Do not build an unnecessarily complex general ledger, banking integration or comprehensive accounting suite.

### 8. Settings

Consolidate essential configuration:

- Organization details.
- User accounts and permissions.
- Service catalogue.
- Pricing.
- Regional measurement conversions.
- Relevant business rules.

Remove unnecessary configuration options that do not support the current operational scope.

## 6. Primary end-to-end workflow

The following workflow is the highest implementation priority.

1. Register a farmer.
2. Register one or more agricultural fields belonging to that farmer.
3. Create a booking for a required agricultural service.
4. Select the relevant field and service.
5. Calculate the estimated service charge.
6. Identify available and compatible machinery, implements and operators.
7. Schedule and confirm the booking.
8. Generate the associated work order.
9. Start the assigned job.
10. Record actual working hours, meter readings, acreage and fuel consumption.
11. Record completion evidence and farmer confirmation.
12. Complete the work order.
13. Generate an accurate invoice.
14. Record full payment, partial payment or deferred payment.
15. Update the customer's outstanding balance.
16. Update machinery utilization and operator work-hour records.
17. Reflect the resulting operational and financial data in management reports.

This workflow must function using actual persisted application data.

A newly created farmer, field, booking or payment must propagate correctly throughout the relevant application modules.

Do not use disconnected mock datasets to simulate successful integration.

Do not consider the workflow complete until it has been executed and verified end to end.

## 7. Supporting mandatory workflows

After establishing the primary workflow, verify and complete the following.

### Tool rental lifecycle

Available tool → checkout → deposit recording → active rental → return → condition assessment → overdue or damage charges → refund or settlement → availability update.

### Maintenance lifecycle

Engine-hour threshold → maintenance due → service scheduling → equipment unavailable where appropriate → service completion → maintenance record update → availability restored.

### Breakdown lifecycle

Breakdown reported → affected machine blocked from allocation → affected bookings identified → mechanic notified or notification recorded → alternative assignment or rescheduling → resolution → machine availability restored.

### Workforce lifecycle

Operator registration → availability configuration → assignment → completed work → recorded hours → compensation calculation → payment record.

### Deferred payment lifecycle

Completed service → invoice → agreed harvest payment date → outstanding balance → reminder status → partial or full settlement → updated farmer statement.

### Group booking lifecycle

Farmer group → participating farmers and fields → agreed group pricing → individual or coordinated bookings → resource allocation → execution → traceable billing.

Preserve all explicit requirements from the original PDF even when simplifying their presentation.

## 8. UX consolidation

Do not perform another speculative visual redesign.

Preserve the established visual identity where it is coherent, and correct inconsistencies through shared components and layout conventions.

The primary objective is to make workflows understandable and efficient.

Use a consistent hierarchy:

Application shell → page header → primary actions → relevant controls → primary workspace → contextual details.

Requirements:

- Consistent typography.
- Consistent spacing.
- Consistent buttons and inputs.
- Consistent status indicators.
- Consistent tables.
- Consistent dialogs and drawers.
- Predictable navigation.
- Clear primary actions.
- Meaningful loading states.
- Useful empty states.
- Actionable error messages.
- Responsive layouts.
- No unexplained blank regions.
- No excessive nested containers.
- No decorative charts without meaningful data.
- No unnecessary dashboard cards.

Use the appropriate interface for each domain.

Customer records should generally use efficient tables and detail views.

Fleet management may use visual equipment cards and table views.

Scheduling should use a functional calendar or timeline where supported.

Financial records should prioritize numerical clarity.

Do not force every page into the same dashboard layout.

Use contextual tabs, detail panels and dialogs to consolidate related functionality without creating unnecessary navigation depth.

Every visible button and interactive control must have a meaningful working purpose.

## 9. Backend and architectural simplification

Retain the existing approved stack:

- Next.js.
- TypeScript.
- Tailwind CSS.
- Existing shared UI components.
- Supabase PostgreSQL.
- Existing authentication and storage integrations.

Do not migrate frameworks or replace the database.

Preserve stable mobile API contracts.

Simplify unnecessary abstraction layers where they genuinely increase complexity without providing meaningful value.

Consolidate duplicated business logic.

Maintain clear domain boundaries.

Preserve transactional integrity, organization-level access control, validation and auditability.

Do not bypass database constraints or security policies to make workflows appear functional.

Do not rewrite working backend services merely to achieve a preferred architectural pattern.

Use the smallest reliable implementation that satisfies the actual business requirement.

## 10. Deferred functionality

Temporarily remove the following from the active product scope unless directly required by a mandatory workflow:

- Advanced AI agents.
- Autonomous operational planning.
- Predictive maintenance models.
- Digital-twin simulation.
- External machinery marketplace.
- Advanced capacity exchange.
- Enterprise procurement workflows.
- Satellite analytics.
- Advanced forecasting.
- Embedded financing.
- Complex automation builders.
- Comprehensive HRMS functionality.
- Advanced accounting functionality.
- Experimental dashboards.
- Placeholder intelligence screens.
- Unnecessary administrative configuration.

Preserve valuable architectural foundations where doing so has negligible maintenance cost.

Document deferred capabilities in `docs/FUTURE_ROADMAP.md`.

Do not expose unfinished future modules in the primary navigation.

Do not allow deferred features to block the core application.

## 11. Implementation priorities

Execute the refactor in the following order.

### Stage 1 — Audit and simplify

- Inspect the full application.
- Classify all features.
- Identify broken core workflows.
- Simplify navigation.
- Consolidate redundant pages.
- Hide or safely remove irrelevant functionality.

### Stage 2 — Establish master data

Ensure reliable creation, editing, retrieval and validation of:

- Farmers.
- Fields.
- Villages.
- Farmer groups.
- Services and pricing.
- Machinery and implements.
- Tools.
- Operators and staff.

### Stage 3 — Complete booking and execution

Connect customer records, fields, bookings, scheduling, resource assignments and work orders.

Verify valid state transitions and conflict prevention.

Complete job execution and verification.

### Stage 4 — Complete financial settlement

Connect completed jobs to invoices, payments, outstanding balances, expenses and compensation.

Verify calculations and data consistency.

### Stage 5 — Complete supporting operations

Finish tool rentals, maintenance, breakdowns, essential inventory and workforce workflows.

### Stage 6 — Consolidate UX

Apply consistent shared layout and interaction conventions throughout the simplified application.

Remove unnecessary visual and navigational complexity.

### Stage 7 — Verify the complete ERP

Run functional tests, integration tests, type checking, linting and production builds.

Execute the primary and supporting workflows using persisted development data.

Fix discovered regressions.

## 12. Requirements traceability

Update the existing requirements matrix.

Every explicit requirement in the original PDF must have:

- Responsible core module.
- Associated workflow.
- Implementation status.
- Acceptance criteria.
- Verification status.
- Remaining blockers, if any.

Distinguish:

- Implemented and verified.
- Implemented but unverified.
- Partially implemented.
- Missing.
- Dependent on external integration.
- Deferred enhancement.

Do not classify a mandatory problem-statement requirement as an optional enhancement simply because it is difficult to implement.

## 13. Development discipline

Do not introduce new features while completing this consolidation.

Do not create new pages unless they are required for a core workflow.

Do not create unnecessary abstractions for hypothetical future requirements.

Do not install new dependencies without a concrete justification.

Do not introduce fake operational data to hide incomplete integrations.

Do not destructively modify existing production or shared development data.

Preserve other developers' uncommitted work.

Make incremental, reviewable changes.

Update AGENTS.md and relevant development documentation to reflect the simplified scope.

Subsequent module enhancement must build upon the verified core rather than expanding the application prematurely.

## 14. Definition of done

The consolidation is complete when:

- The ERP has a simplified and logical navigation structure.
- All visible modules serve a clear operational purpose.
- Unnecessary and unfinished enhancements are removed from active workflows.
- Farmers and fields can be created and reused.
- Bookings can be created, scheduled and assigned.
- Resource conflicts are prevented.
- Work orders can be executed and completed.
- Actual operational measurements can be recorded.
- Invoices can be generated accurately.
- Payments and outstanding balances can be managed.
- Fleet and tool rental workflows function.
- Maintenance and breakdown workflows function.
- Operator availability, working hours and wages are managed.
- Management reports reflect persisted operational data.
- The interface is consistent and understandable.
- Mandatory requirements from the original problem statement remain covered or have explicitly documented blockers.
- Relevant tests and build checks pass, or unresolved failures are reported accurately.

Do not claim completion based on visual appearance alone.

## 15. Final reporting

At completion, provide a concise implementation report containing:

- Initial application problems.
- Features retained.
- Features consolidated.
- Features removed.
- Features deferred.
- Core workflows completed.
- Remaining mandatory requirements.
- Database or API changes.
- UX improvements.
- Functional verification results.
- Test and build results.
- Remaining blockers.
- Recommended order for subsequent module enhancements.

Do not stop after producing an audit report. Perform the actual consolidation and functional refactor.

The final product should be smaller, clearer, more reliable and more complete than the current application.

Our goal is not to maximize the number of features.

Our goal is to make the agricultural rental business genuinely operable through AgriGrid.