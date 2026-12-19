"use client";

import * as React from "react";
import { toast } from "sonner";

import { createInitialFinanceState } from "@/lib/dev/finance-data";
import { formatPaise, type FinanceState } from "@/lib/domain/finance";
import {
  addExpense as addExpenseSvc,
  advanceSubsidyStatus as advanceSubsidyStatusSvc,
  approveTimeEntry as approveTimeEntrySvc,
  createOperatorPayout as createOperatorPayoutSvc,
  markTimeEntriesPaid as markTimeEntriesPaidSvc,
  issueInvoice as issueInvoiceSvc,
  recordDeferredPromise as recordDeferredPromiseSvc,
  recordLoanPayment as recordLoanPaymentSvc,
  recordPayment as recordPaymentSvc,
  settleDeposit as settleDepositSvc,
  upsertRateCard as upsertRateCardSvc,
} from "@/lib/services/finance-service";
import type {
  AddExpenseInput,
  DeferredPromiseInput,
  RecordPaymentInput,
  SettleDepositInput,
  UpsertRateCardInput,
} from "@/lib/validation/finance";

type FinanceContextValue = {
  state: FinanceState;
  /** Replace in-memory finance state (payroll closure, tests). */
  syncFinanceState: (next: FinanceState) => void;
  issueInvoice: (invoiceId: string, managerOverride?: boolean) => boolean;
  recordPayment: (input: RecordPaymentInput) => boolean;
  recordDeferredPromise: (input: DeferredPromiseInput) => boolean;
  settleDeposit: (input: SettleDepositInput) => boolean;
  upsertRateCard: (input: UpsertRateCardInput) => boolean;
  addExpense: (input: AddExpenseInput) => boolean;
  approveTimeEntry: (entryId: string) => boolean;
  markTimeEntriesPaidBatch: (entryIds: string[]) => boolean;
  createOperatorPayout: (operatorName: string) => boolean;
  recordLoanPayment: (loanId: string, installmentId: string) => boolean;
  advanceSubsidyStatus: (subsidyId: string) => boolean;
};

const FinanceContext = React.createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<FinanceState>(() => createInitialFinanceState());

  const apply = React.useCallback(
    <T,>(
      res:
        | { ok: true; data: { state: FinanceState; result: T } }
        | { ok: false; error: { code: string; message: string } },
      onSuccess: (result: T) => void,
    ): boolean => {
      if (!res.ok) {
        toast.error(res.error.message);
        return false;
      }
      setState(res.data.state);
      onSuccess(res.data.result);
      return true;
    },
    [],
  );

  const value = React.useMemo<FinanceContextValue>(
    () => ({
      state,
      syncFinanceState: setState,
      issueInvoice: (id, override) =>
        apply(issueInvoiceSvc(state, id, override), ({ invoiceNo }) => {
          toast.success(`Issued ${invoiceNo} (0% GST tax snapshot locked).`);
        }),
      recordPayment: (input) =>
        apply(recordPaymentSvc(state, input), ({ status, overpaymentCreditPaise }) => {
          toast.success(
            `Payment allocated → invoice ${status.replace("_", " ")}${
              overpaymentCreditPaise > 0
                ? ` (${formatPaise(overpaymentCreditPaise)} credit logged)`
                : ""
            }.`,
          );
        }),
      recordDeferredPromise: (input) =>
        apply(recordDeferredPromiseSvc(state, input), () => {
          toast.success("Deferred harvest promise recorded.");
        }),
      settleDeposit: (input) =>
        apply(settleDepositSvc(state, input), ({ refundPaise, customerBalanceDuePaise }) => {
          if (customerBalanceDuePaise > 0) {
            toast.warning(
              `Deposit exhausted — ${formatPaise(customerBalanceDuePaise)} customer balance due.`,
            );
          } else {
            toast.success(`Deposit settled — refund ${formatPaise(refundPaise)}.`);
          }
        }),
      upsertRateCard: (input) =>
        apply(upsertRateCardSvc(state, input), ({ sku }) => {
          toast.success(`Rate card ${sku} saved.`);
        }),
      addExpense: (input) =>
        apply(addExpenseSvc(state, input), () => {
          toast.success("Expense recorded.");
        }),
      approveTimeEntry: (id) =>
        apply(approveTimeEntrySvc(state, id), () => {
          toast.success("Time entry approved.");
        }),
      markTimeEntriesPaidBatch: (entryIds) => {
        const res = markTimeEntriesPaidSvc(state, entryIds);
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        setState(res.data);
        return true;
      },
      createOperatorPayout: (name) =>
        apply(createOperatorPayoutSvc(state, name), ({ batchRef, amountPaise }) => {
          toast.success(`Payout ${batchRef} created for ${formatPaise(amountPaise)}.`);
        }),
      recordLoanPayment: (loanId, instId) =>
        apply(recordLoanPaymentSvc(state, loanId, instId), () => {
          toast.success("EMI installment marked paid.");
        }),
      advanceSubsidyStatus: (subId) =>
        apply(advanceSubsidyStatusSvc(state, subId), ({ status }) => {
          toast.success(`Subsidy claim updated to ${status}.`);
        }),
    }),
    [state, apply],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = React.useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}
