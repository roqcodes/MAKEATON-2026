# Phase 05 — Financial Management

## Agent instructions

Never use float for money. GST for Dharti **farm hire = 0%** with configurable org tax profile. Server-side invoice issuance only.

---

## Phase objective

Implement **Domain E — Financial and commercial management**: rate cards, **invoices** (GST zero-rated farm hire), **payments** (cash/UPI/partial/**deferred harvest**), **consolidated statements**, deposits/refunds/deductions, expenses & fuel rollup, **operator compensation**, **EMI**, **subsidy**, **machine profitability** inputs, **village receivables** data layer.

---

## Business context

Farmers pay cash/UPI, often **partially**, with balance **after harvest**. Office needs **one bill** per farmer per season. **Tool deposits** adjust for damage. Owners track **EMI** on financed combines and **subsidy** claims. **GST on farm hire services is zero-rated** in the scenario (not a universal global rule—store per org).

---

## Dependencies

- Completed work orders with farmer confirmation (Phase 03)
- Tool rentals + deposits (Phase 04)
- Group pricing snapshots (Phase 02)
- Rate card admin: `/admin/pricing` (this phase)

---

## Domain boundaries

**In scope:** `/finance/*`, `/admin/pricing`.

**Out of scope:** Control tower charts (06), Tally export.

---

## Required functionality

### Pricing (`/admin/pricing`)

- Rate cards: hourly, per_acre, daily per service SKU; effective dates.

### Invoices (`/finance/invoices`)

- Generate from work order(s) / tool charges.
- Line items with tax rate snapshot (**0%** farm hire).
- Status: draft → issued → partially_paid → paid.
- **Consolidated** invoice spanning multiple WOs same farmer/season.

### Payments (`/finance/payments`)

- Record cash/UPI with reference.
- Allocate to one or more invoices (partial).
- **Deferred payment promise** for harvest date + outstanding aging.

### Deposits (`/finance/deposits`)

- List held deposits; apply **deductions**; issue **refunds**.

### Expenses & fuel (`/finance/expenses`)

- Operational expenses; fuel rollup from `fuel_transactions` by machine/job.

### Operator compensation (`/finance/operators`)

- Approve time entries; create payout batch.

### Financing & subsidies (`/finance/financing`)

- Equipment loans + installment schedule; mark paid.
- Subsidy claims workflow (submitted/approved/received).

### Reporting feeds (for Phase 06)

- Views: revenue by machine, outstanding by village, machine cost components.

---

## Database entities

`rate_cards`, `invoices`, `invoice_lines`, `payments`, `payment_allocations`, `deferred_payment_promises`, `deposits`, `deposit_deductions`, `refunds`, `expenses`, `operator_time_entries`, `operator_payouts`, `equipment_loans`, `loan_installments`, `subsidy_claims`.

---

## Business rules

| Rule | Detail |
|------|--------|
| Invoice issue | Requires farmer confirmation unless manager override with audit |
| GST | `tax_rate` on line from org profile; Dharti demo 0% farm hire |
| Partial pay | Sum allocations ≤ payment amount |
| Deferred | Does not mark invoice paid; tracks promise |
| Deposit | Refund = deposit - deductions |
| Operator pay | Hours × rate or fixed per job from config |
| EMI | Installment overdue flags |
| Currency | INR `numeric(12,2)` |

---

## Routes & components

`InvoiceBuilder`, `PaymentAllocator`, `DeferredPromiseForm`, `DepositSettlement`, `FinancialSummary`, `GstBreakdown` (zero lines still shown), `ConsolidatedStatementView`.

---

## API & services

`issueInvoice`, `voidInvoice` (restricted), `recordPayment`, `allocatePayment`, `recordDeferredPromise`, `settleDeposit`, `createOperatorPayout`, `recordLoanPayment`.

Postgres transaction for payment allocation.

---

## Security

Only `accounts`/`owner` issue invoices and record payments; audit all.

---

## Edge cases

- Invoice before dispute resolved → blocked.
- Overpayment → credit balance on customer (ledger note).
- Write-off bad debt → `written_off` with approval.
- Group discount appears as line discount not negative tax.

---

## Acceptance criteria

1. Invoice from WO with 0% GST lines.
2. Partial UPI payment + remaining deferred harvest promise.
3. Consolidated statement with 2+ WOs.
4. Tool deposit deduction + refund remainder.
5. EMI installment due visible; subsidy status tracked.
6. **R43–R52, R35–R38** matrix.

---

## Tests

Allocation math; tax snapshot immutability after issue.

---

## Exclusions

- e-Invoice IRN integration
- Automated bank reconciliation

---

## Definition of done

All finance routes + pricing admin functional with seed transactions.

---

## Documentation updates

`DOMAIN_WORKFLOWS.md` §10–13; `API_CONTRACTS.md` invoice DTO; matrix + PROGRESS.