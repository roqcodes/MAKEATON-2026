"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useWorkspace } from "@/features/workspace/workspace-context";
import type { FinanceState } from "@/lib/domain/finance";
import type { ServiceResult } from "@/lib/services/interfaces";
import {
  addExpenseRecord,
  advanceSubsidyRecord,
  approveTimeEntryRecord,
  createEquipmentLoanRecord,
  createManualInvoiceRecord,
  createOperatorPayoutRecord,
  createSubsidyClaimRecord,
  issueInvoiceRecord,
  markTimeEntriesPaidRecord,
  recordDeferredPromiseRecord,
  recordLoanPaymentRecord,
  recordPaymentRecord,
  settleDepositRecord,
  updateInvoiceLineRecord,
  updateTimeEntryHoursRecord,
  upsertRateCardRecord,
} from "@/lib/server/workspace-mutate";
import type {
  AddExpenseInput,
  CreateInvoiceInput,
  CreateLoanInput,
  CreateSubsidyInput,
  DeferredPromiseInput,
  RecordPaymentInput,
  SettleDepositInput,
  UpsertRateCardInput,
} from "@/lib/validation/finance";

type FinanceContextValue = {
  state: FinanceState;
  syncFinanceState: (next: FinanceState) => void;
  createInvoice: (input: CreateInvoiceInput) => Promise<boolean>;
  issueInvoice: (invoiceId: string, managerOverride?: boolean) => Promise<boolean>;
  updateInvoiceLine: (input: {
    invoiceId: string;
    lineId: string;
    quantity: number;
    unitPriceInr: number;
  }) => Promise<boolean>;
  recordPayment: (input: RecordPaymentInput) => Promise<boolean>;
  recordDeferredPromise: (input: DeferredPromiseInput) => Promise<boolean>;
  settleDeposit: (input: SettleDepositInput) => Promise<boolean>;
  upsertRateCard: (input: UpsertRateCardInput) => Promise<boolean>;
  addExpense: (input: AddExpenseInput) => Promise<boolean>;
  approveTimeEntry: (entryId: string) => Promise<boolean>;
  updateTimeEntryHours: (entryId: string, hours: number) => Promise<boolean>;
  markTimeEntriesPaidBatch: (entryIds: string[]) => Promise<boolean>;
  createOperatorPayout: (operatorName: string) => Promise<boolean>;
  createLoan: (input: CreateLoanInput) => Promise<boolean>;
  recordLoanPayment: (loanId: string, installmentId: string) => Promise<boolean>;
  createSubsidy: (input: CreateSubsidyInput) => Promise<boolean>;
  advanceSubsidyStatus: (subsidyId: string) => Promise<boolean>;
};

const FinanceContext = React.createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const initial = useWorkspace().finance;
  const router = useRouter();
  const [state, setState] = React.useState(initial);
  React.useEffect(() => setState(initial), [initial]);

  const persist = React.useCallback(
    async (pending: Promise<ServiceResult<unknown>>, success: string) => {
      const res = await pending;
      if (!res.ok) {
        toast.error(res.error.message);
        return false;
      }
      toast.success(success);
      router.refresh();
      return true;
    },
    [router],
  );

  const value = React.useMemo<FinanceContextValue>(
    () => ({
      state,
      syncFinanceState: setState,
      createInvoice: (input) => persist(createManualInvoiceRecord(input), "Invoice created."),
      issueInvoice: (id, override) => persist(issueInvoiceRecord(id, override), "Invoice issued."),
      updateInvoiceLine: (input) => persist(updateInvoiceLineRecord(input), "Invoice updated."),
      recordPayment: (input) => persist(recordPaymentRecord(input), "Payment recorded."),
      recordDeferredPromise: (input) => persist(recordDeferredPromiseRecord(input), "Harvest promise saved."),
      settleDeposit: (input) => persist(settleDepositRecord(input), "Deposit settled."),
      upsertRateCard: (input) => persist(upsertRateCardRecord(input), "Rate card saved."),
      addExpense: (input) => persist(addExpenseRecord(input), "Expense saved."),
      approveTimeEntry: (id) => persist(approveTimeEntryRecord(id), "Time entry approved."),
      updateTimeEntryHours: (id, hours) =>
        persist(updateTimeEntryHoursRecord(id, hours), "Operator hours updated."),
      markTimeEntriesPaidBatch: (ids) => persist(markTimeEntriesPaidRecord(ids), "Time entries marked paid."),
      createOperatorPayout: (name) => persist(createOperatorPayoutRecord(name), "Operator payout saved."),
      createLoan: (input) => persist(createEquipmentLoanRecord(input), "Equipment loan created."),
      recordLoanPayment: (_loanId, installmentId) =>
        persist(recordLoanPaymentRecord(installmentId), "EMI marked paid."),
      createSubsidy: (input) => persist(createSubsidyClaimRecord(input), "Subsidy claim created."),
      advanceSubsidyStatus: (id) => persist(advanceSubsidyRecord(id), "Subsidy status updated."),
    }),
    [state, persist],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = React.useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}
