/**
 * Phase 05 Financial Domain — INTEGER PAISE ONLY.
 * Never use floating-point numbers for money calculations.
 * 1 INR = 100 paise.
 */

export type Paise = number; // integer paise

export function inrToPaise(inr: number): Paise {
  return Math.round(inr * 100);
}

export function formatPaise(paise: Paise): string {
  const inr = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(inr);
}

export type RateCard = {
  id: string;
  sku: string;
  label: string;
  unit: "hour" | "acre" | "day" | "fixed";
  ratePaise: Paise;
  taxRateBps: number; // 0 for Dharti farm hire (0%)
  effectiveFrom: string;
  isActive: boolean;
};

export type InvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "void"
  | "written_off";

export type InvoiceLine = {
  id: string;
  description: string;
  workOrderRef?: string;
  machineName?: string;
  quantityHundredths: number; // e.g. 7.5 acres = 750
  unit: "hour" | "acre" | "day" | "fixed";
  unitPricePaise: Paise;
  discountPaise: Paise; // line discount (never negative tax)
  taxRateBps: number; // immutable snapshot once issued
  hsnSac: string;
  lineSubtotalPaise: Paise;
  taxAmountPaise: Paise;
  lineTotalPaise: Paise;
};

export type Invoice = {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  villageName: string;
  season: string;
  isConsolidated: boolean;
  status: InvoiceStatus;
  taxProfileLabel: string; // e.g. "farm_hire_zero_rated"
  farmerConfirmed: boolean;
  hasDispute: boolean;
  lines: InvoiceLine[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  paidPaise: Paise;
  issueDate: string;
  dueDate: string;
  issuedAt?: string;
  notes?: string;
};

export type PaymentMethod = "cash" | "upi" | "bank_transfer" | "adjustment";

export type PaymentRecord = {
  id: string;
  customerId: string;
  customerName: string;
  amountPaise: Paise;
  allocatedPaise: Paise;
  method: PaymentMethod;
  referenceNo: string;
  receivedAt: string;
  notes?: string;
};

export type PaymentAllocation = {
  id: string;
  paymentId: string;
  invoiceId: string;
  invoiceNo: string;
  amountPaise: Paise;
  createdAt: string;
};

export type DeferredPaymentPromise = {
  id: string;
  customerId: string;
  customerName: string;
  invoiceId: string;
  invoiceNo: string;
  promisedAmountPaise: Paise;
  promiseDate: string;
  cropNote: string;
  status: "open" | "kept" | "overdue";
  createdAt: string;
};

export type FinanceDeposit = {
  id: string;
  toolRentalNo: string;
  customerName: string;
  toolName: string;
  amountPaise: Paise;
  deductedPaise: Paise;
  refundedPaise: Paise;
  customerBalanceDuePaise: Paise;
  deductionReason?: string;
  status: "held" | "pending_settlement" | "partially_refunded" | "refunded" | "forfeited";
  createdAt: string;
};

export type ExpenseRecord = {
  id: string;
  category: "fuel" | "repair" | "spares" | "transport" | "other";
  machineName?: string;
  workOrderRef?: string;
  liters?: number;
  amountPaise: Paise;
  incurredAt: string;
  notes: string;
};

export type OperatorTimeEntry = {
  id: string;
  operatorId: string;
  operatorName: string;
  workOrderRef: string;
  hoursHundredths: number;
  ratePaisePerHour: Paise;
  totalPaise: Paise;
  workedOn: string;
  status: "pending" | "approved" | "paid";
};

export type OperatorPayoutBatch = {
  id: string;
  batchRef: string;
  operatorName: string;
  amountPaise: Paise;
  method: PaymentMethod;
  paidAt: string;
};

export type LoanInstallment = {
  id: string;
  installmentNo: number;
  dueDate: string;
  amountPaise: Paise;
  status: "due" | "paid" | "overdue";
  paidAt?: string;
};

export type EquipmentLoan = {
  id: string;
  machineName: string;
  lender: string;
  principalPaise: Paise;
  emiPaise: Paise;
  installments: LoanInstallment[];
};

export type SubsidyClaim = {
  id: string;
  machineName: string;
  schemeName: string;
  claimPercent: number;
  amountPaise: Paise;
  status: "draft" | "submitted" | "approved" | "received";
  updatedAt: string;
};

export type FinanceState = {
  orgTaxProfile: {
    label: string;
    farmHireTaxRateBps: number; // 0 bps = 0% GST for Dharti
  };
  rateCards: RateCard[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  allocations: PaymentAllocation[];
  deferredPromises: DeferredPaymentPromise[];
  deposits: FinanceDeposit[];
  expenses: ExpenseRecord[];
  timeEntries: OperatorTimeEntry[];
  payouts: OperatorPayoutBatch[];
  loans: EquipmentLoan[];
  subsidies: SubsidyClaim[];
  auditLog: { id: string; action: string; detail: string; createdAt: string }[];
};

// ---------------------------------------------------------------------------
// Pure Integer-Paise Calculations
// ---------------------------------------------------------------------------

export function computeInvoiceLine(input: {
  id: string;
  description: string;
  workOrderRef?: string;
  machineName?: string;
  quantity: number;
  unit: "hour" | "acre" | "day" | "fixed";
  unitPricePaise: Paise;
  discountPaise?: Paise;
  taxRateBps: number;
  hsnSac?: string;
}): InvoiceLine {
  const quantityHundredths = Math.round(Math.max(0, input.quantity) * 100);
  const grossPaise = Math.round((quantityHundredths * input.unitPricePaise) / 100);
  const discountPaise = Math.min(grossPaise, Math.max(0, Math.round(input.discountPaise ?? 0)));
  const lineSubtotalPaise = grossPaise - discountPaise;
  const taxAmountPaise = Math.round((lineSubtotalPaise * Math.max(0, input.taxRateBps)) / 10000);
  const lineTotalPaise = lineSubtotalPaise + taxAmountPaise;

  return {
    id: input.id,
    description: input.description,
    workOrderRef: input.workOrderRef,
    machineName: input.machineName,
    quantityHundredths,
    unit: input.unit,
    unitPricePaise: Math.round(input.unitPricePaise),
    discountPaise,
    taxRateBps: input.taxRateBps,
    hsnSac: input.hsnSac ?? "998599",
    lineSubtotalPaise,
    taxAmountPaise,
    lineTotalPaise,
  };
}

export function computeInvoiceTotals(lines: InvoiceLine[]): {
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
} {
  return lines.reduce(
    (acc, line) => ({
      subtotalPaise: acc.subtotalPaise + line.lineSubtotalPaise,
      discountPaise: acc.discountPaise + line.discountPaise,
      taxPaise: acc.taxPaise + line.taxAmountPaise,
      totalPaise: acc.totalPaise + line.lineTotalPaise,
    }),
    { subtotalPaise: 0, discountPaise: 0, taxPaise: 0, totalPaise: 0 },
  );
}

/**
 * Deposit refund math in integer paise.
 * Refund = max(0, deposit - deductions); shortfall becomes customer balance due.
 */
export function computeDepositSettlement(
  depositPaise: Paise,
  deductionPaise: Paise,
): {
  refundPaise: Paise;
  customerBalanceDuePaise: Paise;
  status: FinanceDeposit["status"];
} {
  const safeDeposit = Math.max(0, Math.round(depositPaise));
  const safeDeduction = Math.max(0, Math.round(deductionPaise));
  const refundPaise = Math.max(0, safeDeposit - safeDeduction);
  const customerBalanceDuePaise = Math.max(0, safeDeduction - safeDeposit);

  const status: FinanceDeposit["status"] =
    safeDeduction === 0
      ? "refunded"
      : customerBalanceDuePaise > 0
        ? "forfeited"
        : "partially_refunded";

  return { refundPaise, customerBalanceDuePaise, status };
}

export function invoiceOutstandingPaise(invoice: Pick<Invoice, "totalPaise" | "paidPaise">): Paise {
  return Math.max(0, invoice.totalPaise - invoice.paidPaise);
}
