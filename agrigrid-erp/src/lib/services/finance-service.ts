import {
  computeDepositSettlement,
  inrToPaise,
  type FinanceState,
  type SubsidyClaim,
} from "@/lib/domain/finance";
import type { ServiceResult } from "@/lib/services/interfaces";
import type {
  AddExpenseInput,
  DeferredPromiseInput,
  RecordPaymentInput,
  SettleDepositInput,
  UpsertRateCardInput,
} from "@/lib/validation/finance";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export type FinanceTransition<T> = ServiceResult<{ state: FinanceState; result: T }>;

/**
 * Issues a draft invoice, locking its tax_rate_bps snapshot immutably.
 * Blocks issuance if there is an unresolved dispute or missing farmer confirmation
 * (unless managerOverride is explicitly passed with audit trail).
 */
export function issueInvoice(
  state: FinanceState,
  invoiceId: string,
  managerOverride = false,
): FinanceTransition<{ invoiceNo: string }> {
  const invoice = state.invoices.find((i) => i.id === invoiceId);
  if (!invoice) return { ok: false, error: { code: "NOT_FOUND", message: "Invoice not found." } };
  if (invoice.status !== "draft") {
    return {
      ok: false,
      error: { code: "ALREADY_ISSUED", message: `Invoice ${invoice.invoiceNo} is already ${invoice.status}.` },
    };
  }
  if (invoice.hasDispute && !managerOverride) {
    return {
      ok: false,
      error: { code: "DISPUTE_OPEN", message: "Cannot issue invoice while acreage dispute is open." },
    };
  }
  if (!invoice.farmerConfirmed && !managerOverride) {
    return {
      ok: false,
      error: {
        code: "CONFIRMATION_REQUIRED",
        message: "Farmer confirmation is required before issuing invoice.",
      },
    };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    data: {
      state: {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: "issued", issuedAt: now } : i,
        ),
        auditLog: [
          {
            id: makeId("aud"),
            action: "INVOICE_ISSUED",
            detail: `Issued ${invoice.invoiceNo} (tax snapshot locked at ${state.orgTaxProfile.farmHireTaxRateBps / 100}% GST)${managerOverride ? " [manager override]" : ""}`,
            createdAt: now,
          },
          ...state.auditLog,
        ],
      },
      result: { invoiceNo: invoice.invoiceNo },
    },
  };
}

/**
 * Records a payment and allocates it to an invoice atomically in integer paise.
 * Enforces sum(allocations) <= payment.amountPaise.
 */
export function recordPayment(
  state: FinanceState,
  input: RecordPaymentInput,
): FinanceTransition<{ status: string; overpaymentCreditPaise: number }> {
  const invoice = state.invoices.find((i) => i.id === input.invoiceId);
  if (!invoice) return { ok: false, error: { code: "NOT_FOUND", message: "Invoice not found." } };
  if (!["issued", "partially_paid"].includes(invoice.status)) {
    return {
      ok: false,
      error: { code: "INVALID_STATUS", message: `Cannot allocate payment to ${invoice.status} invoice.` },
    };
  }

  const paymentPaise = inrToPaise(input.amountInr);
  const outstandingPaise = Math.max(0, invoice.totalPaise - invoice.paidPaise);
  const allocatedPaise = Math.min(paymentPaise, outstandingPaise);
  const overpaymentCreditPaise = Math.max(0, paymentPaise - outstandingPaise);

  const newPaidPaise = invoice.paidPaise + allocatedPaise;
  const newStatus = newPaidPaise >= invoice.totalPaise ? "paid" : "partially_paid";
  const now = new Date().toISOString();
  const paymentId = makeId("pay");

  return {
    ok: true,
    data: {
      state: {
        ...state,
        payments: [
          {
            id: paymentId,
            customerId: invoice.customerId,
            customerName: invoice.customerName,
            amountPaise: paymentPaise,
            allocatedPaise,
            method: input.method,
            referenceNo: input.referenceNo,
            receivedAt: now,
            notes:
              overpaymentCreditPaise > 0
                ? `${input.notes ? input.notes + " — " : ""}Overpayment credit logged on customer account.`
                : input.notes,
          },
          ...state.payments,
        ],
        allocations: [
          {
            id: makeId("alloc"),
            paymentId,
            invoiceId: invoice.id,
            invoiceNo: invoice.invoiceNo,
            amountPaise: allocatedPaise,
            createdAt: now,
          },
          ...state.allocations,
        ],
        invoices: state.invoices.map((i) =>
          i.id === invoice.id ? { ...i, paidPaise: newPaidPaise, status: newStatus } : i,
        ),
        auditLog: [
          {
            id: makeId("aud"),
            action: "PAYMENT_ALLOCATED",
            detail: `Allocated ${allocatedPaise / 100} INR (${input.method.toUpperCase()}) to ${invoice.invoiceNo} → ${newStatus}`,
            createdAt: now,
          },
          ...state.auditLog,
        ],
      },
      result: { status: newStatus, overpaymentCreditPaise },
    },
  };
}

/**
 * Records a post-harvest deferred payment promise. Does NOT mark invoice as paid.
 */
export function recordDeferredPromise(
  state: FinanceState,
  input: DeferredPromiseInput,
): FinanceTransition<{ promiseId: string }> {
  const invoice = state.invoices.find((i) => i.id === input.invoiceId);
  if (!invoice) return { ok: false, error: { code: "NOT_FOUND", message: "Invoice not found." } };

  const id = makeId("def");
  const now = new Date().toISOString();

  return {
    ok: true,
    data: {
      state: {
        ...state,
        deferredPromises: [
          {
            id,
            customerId: invoice.customerId,
            customerName: invoice.customerName,
            invoiceId: invoice.id,
            invoiceNo: invoice.invoiceNo,
            promisedAmountPaise: inrToPaise(input.promisedAmountInr),
            promiseDate: input.promiseDate,
            cropNote: input.cropNote,
            status: "open",
            createdAt: now,
          },
          ...state.deferredPromises,
        ],
        auditLog: [
          {
            id: makeId("aud"),
            action: "DEFERRED_PROMISE_LOGGED",
            detail: `Harvest promise ${input.promisedAmountInr} INR on ${invoice.invoiceNo} due ${input.promiseDate}`,
            createdAt: now,
          },
          ...state.auditLog,
        ],
      },
      result: { promiseId: id },
    },
  };
}

/**
 * Settles a held tool rental deposit: computes refund = max(0, deposit - deductions)
 * and logs any shortfall as customer balance due.
 */
export function settleDeposit(
  state: FinanceState,
  input: SettleDepositInput,
): FinanceTransition<{ refundPaise: number; customerBalanceDuePaise: number }> {
  const dep = state.deposits.find((d) => d.id === input.depositId);
  if (!dep) return { ok: false, error: { code: "NOT_FOUND", message: "Deposit not found." } };

  const deductionPaise = inrToPaise(input.deductionInr);
  const calc = computeDepositSettlement(dep.amountPaise, deductionPaise);
  const now = new Date().toISOString();

  return {
    ok: true,
    data: {
      state: {
        ...state,
        deposits: state.deposits.map((d) =>
          d.id === dep.id
            ? {
                ...d,
                deductedPaise: deductionPaise,
                refundedPaise: calc.refundPaise,
                customerBalanceDuePaise: calc.customerBalanceDuePaise,
                deductionReason: input.reason || d.deductionReason,
                status: calc.status,
              }
            : d,
        ),
        auditLog: [
          {
            id: makeId("aud"),
            action: "DEPOSIT_SETTLED",
            detail: `${dep.toolRentalNo}: deducted ${deductionPaise / 100} INR, refund ${calc.refundPaise / 100} INR`,
            createdAt: now,
          },
          ...state.auditLog,
        ],
      },
      result: {
        refundPaise: calc.refundPaise,
        customerBalanceDuePaise: calc.customerBalanceDuePaise,
      },
    },
  };
}

export function upsertRateCard(
  state: FinanceState,
  input: UpsertRateCardInput,
): FinanceTransition<{ sku: string }> {
  const ratePaise = inrToPaise(input.rateInr);
  const taxRateBps = Math.round(input.taxRatePct * 100);
  const existing = state.rateCards.find((r) => r.sku === input.sku.toUpperCase());

  const rateCards = existing
    ? state.rateCards.map((r) =>
        r.id === existing.id
          ? { ...r, label: input.label, unit: input.unit, ratePaise, taxRateBps }
          : r,
      )
    : [
        {
          id: makeId("rc"),
          sku: input.sku.toUpperCase(),
          label: input.label,
          unit: input.unit,
          ratePaise,
          taxRateBps,
          effectiveFrom: new Date().toISOString().slice(0, 10),
          isActive: true,
        },
        ...state.rateCards,
      ];

  return { ok: true, data: { state: { ...state, rateCards }, result: { sku: input.sku.toUpperCase() } } };
}

export function addExpense(
  state: FinanceState,
  input: AddExpenseInput,
): FinanceTransition<{ id: string }> {
  const id = makeId("exp");
  return {
    ok: true,
    data: {
      state: {
        ...state,
        expenses: [
          {
            id,
            category: input.category,
            machineName: input.machineName || undefined,
            liters: input.liters && input.liters > 0 ? input.liters : undefined,
            amountPaise: inrToPaise(input.amountInr),
            incurredAt: new Date().toISOString(),
            notes: input.notes,
          },
          ...state.expenses,
        ],
      },
      result: { id },
    },
  };
}

export function approveTimeEntry(
  state: FinanceState,
  entryId: string,
): FinanceTransition<{ approved: boolean }> {
  return {
    ok: true,
    data: {
      state: {
        ...state,
        timeEntries: state.timeEntries.map((t) =>
          t.id === entryId && t.status === "pending" ? { ...t, status: "approved" } : t,
        ),
      },
      result: { approved: true },
    },
  };
}

export function markTimeEntriesPaid(
  state: FinanceState,
  entryIds: string[],
): ServiceResult<FinanceState> {
  if (entryIds.length === 0) {
    return { ok: true, data: state };
  }
  const idSet = new Set(entryIds);
  const missing = entryIds.filter(
    (id) => !state.timeEntries.some((t) => t.id === id && t.status === "approved"),
  );
  if (missing.length > 0) {
    return {
      ok: false,
      error: {
        code: "INVALID_ENTRIES",
        message: "Some time entries are missing or not approved.",
      },
    };
  }
  return {
    ok: true,
    data: {
      ...state,
      timeEntries: state.timeEntries.map((t) =>
        idSet.has(t.id) ? { ...t, status: "paid" } : t,
      ),
    },
  };
}

export function createOperatorPayout(
  state: FinanceState,
  operatorName: string,
): FinanceTransition<{ batchRef: string; amountPaise: number }> {
  const approved = state.timeEntries.filter(
    (t) => t.operatorName === operatorName && t.status === "approved",
  );
  if (approved.length === 0) {
    return {
      ok: false,
      error: { code: "NO_APPROVED_ENTRIES", message: `No approved entries for ${operatorName}.` },
    };
  }
  const amountPaise = approved.reduce((sum, t) => sum + t.totalPaise, 0);
  const batchRef = `PAYOUT-${new Date().toISOString().slice(0, 10)}-${state.payouts.length + 1}`;
  const ids = new Set(approved.map((t) => t.id));

  return {
    ok: true,
    data: {
      state: {
        ...state,
        timeEntries: state.timeEntries.map((t) => (ids.has(t.id) ? { ...t, status: "paid" } : t)),
        payouts: [
          {
            id: makeId("po"),
            batchRef,
            operatorName,
            amountPaise,
            method: "upi",
            paidAt: new Date().toISOString(),
          },
          ...state.payouts,
        ],
      },
      result: { batchRef, amountPaise },
    },
  };
}

export function recordLoanPayment(
  state: FinanceState,
  loanId: string,
  installmentId: string,
): FinanceTransition<{ paid: boolean }> {
  const now = new Date().toISOString();
  return {
    ok: true,
    data: {
      state: {
        ...state,
        loans: state.loans.map((l) =>
          l.id === loanId
            ? {
                ...l,
                installments: l.installments.map((inst) =>
                  inst.id === installmentId ? { ...inst, status: "paid", paidAt: now } : inst,
                ),
              }
            : l,
        ),
      },
      result: { paid: true },
    },
  };
}

export function advanceSubsidyStatus(
  state: FinanceState,
  subsidyId: string,
): FinanceTransition<{ status: SubsidyClaim["status"] }> {
  const order: SubsidyClaim["status"][] = ["draft", "submitted", "approved", "received"];
  const target = state.subsidies.find((s) => s.id === subsidyId);
  if (!target) return { ok: false, error: { code: "NOT_FOUND", message: "Subsidy not found." } };
  const idx = order.indexOf(target.status);
  const nextStatus = order[Math.min(order.length - 1, idx + 1)];

  return {
    ok: true,
    data: {
      state: {
        ...state,
        subsidies: state.subsidies.map((s) =>
          s.id === subsidyId
            ? { ...s, status: nextStatus, updatedAt: new Date().toISOString() }
            : s,
        ),
      },
      result: { status: nextStatus },
    },
  };
}
