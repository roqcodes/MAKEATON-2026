import { describe, expect, it } from "vitest";

import { createInitialFinanceState } from "./fixtures/finance-data";
import {
  computeDepositSettlement,
  computeInvoiceLine,
  computeInvoiceTotals,
  inrToPaise,
} from "@/lib/domain/finance";
import {
  issueInvoice,
  recordDeferredPromise,
  recordPayment,
  settleDeposit,
} from "@/lib/services/finance-service";

describe("Phase 05 — Financial Management (Integer Paise)", () => {
  it("computes consolidated invoice with 0% GST and line discount (no float errors)", () => {
    const line1 = computeInvoiceLine({
      id: "l1",
      description: "Seed Drill",
      quantity: 7.5,
      unit: "acre",
      unitPricePaise: inrToPaise(900),
      discountPaise: inrToPaise(338),
      taxRateBps: 0,
    });
    const line2 = computeInvoiceLine({
      id: "l2",
      description: "Rotavator",
      quantity: 4,
      unit: "hour",
      unitPricePaise: inrToPaise(1000),
      discountPaise: inrToPaise(200),
      taxRateBps: 0,
    });

    const totals = computeInvoiceTotals([line1, line2]);
    expect(totals.taxPaise).toBe(0);
    expect(totals.discountPaise).toBe(inrToPaise(538));
    expect(totals.totalPaise).toBe(inrToPaise(6412 + 3800));
  });

  it("locks tax snapshot on issue and blocks double issue", () => {
    const state = createInitialFinanceState();
    const issued = issueInvoice(state, "inv-503");
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    const inv = issued.data.state.invoices.find((i) => i.id === "inv-503")!;
    expect(inv.status).toBe("issued");
    expect(inv.taxPaise).toBe(0);
    expect(inv.issuedAt).toBeDefined();

    const again = issueInvoice(issued.data.state, "inv-503");
    expect(again.ok).toBe(false);
  });

  it("allocates partial UPI payment and records overpayment credit cleanly", () => {
    const state = createInitialFinanceState();
    const partial = recordPayment(state, {
      customerId: "c2",
      customerName: "Meena Solanki",
      invoiceId: "inv-502",
      amountInr: 4000,
      method: "upi",
      referenceNo: "UPI/TEST/001",
    });

    expect(partial.ok).toBe(true);
    if (!partial.ok) return;
    expect(partial.data.result.status).toBe("partially_paid");
    expect(partial.data.result.overpaymentCreditPaise).toBe(0);

    const over = recordPayment(partial.data.state, {
      customerId: "c2",
      customerName: "Meena Solanki",
      invoiceId: "inv-502",
      amountInr: 7000,
      method: "cash",
      referenceNo: "CASH/002",
    });
    expect(over.ok).toBe(true);
    if (!over.ok) return;
    expect(over.data.result.status).toBe("paid");
    expect(over.data.result.overpaymentCreditPaise).toBe(inrToPaise(1000));
  });

  it("keeps invoice unpaid when deferred harvest promise is logged", () => {
    const state = createInitialFinanceState();
    const res = recordDeferredPromise(state, {
      invoiceId: "inv-502",
      promisedAmountInr: 10000,
      promiseDate: "2027-04-01",
      cropNote: "Wheat harvest",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.state.invoices.find((i) => i.id === "inv-502")!.status).toBe("issued");
  });

  it("settles deposit deductions and computes customer shortfall when exceeded", () => {
    const calc = computeDepositSettlement(inrToPaise(1000), inrToPaise(1250));
    expect(calc.refundPaise).toBe(0);
    expect(calc.customerBalanceDuePaise).toBe(inrToPaise(250));
    expect(calc.status).toBe("forfeited");

    const state = createInitialFinanceState();
    const settled = settleDeposit(state, {
      depositId: "dep-101",
      deductionInr: 350,
      reason: "Hose leak repair",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.data.result.refundPaise).toBe(inrToPaise(650));
  });
});
