"use client";

import * as React from "react";
import { toast } from "sonner";

import { useFinance } from "@/features/finance/finance-store";
import { createInitialHrState } from "@/lib/dev/hr-data";
import { formatPaise } from "@/lib/domain/finance";
import type { HrState, OnboardingChecklist } from "@/lib/domain/hr";
import {
  addPayrollAdjustment,
  getPayrollPreview,
  markPayrollMonthPaid,
  onboardEmployee,
  updateEmployeeChecklist,
} from "@/lib/services/hr-service";
import type { CompleteOnboardingInput, PayrollAdjustmentInput } from "@/lib/validation/hr";

type HrContextValue = {
  state: HrState;
  onboardEmployee: (input: CompleteOnboardingInput) => boolean;
  updateChecklist: (employeeId: string, checklist: OnboardingChecklist) => boolean;
  addAdjustment: (input: PayrollAdjustmentInput) => boolean;
  payrollPreview: (year: number, month: number) => ReturnType<typeof getPayrollPreview>;
  markMonthPaid: (year: number, month: number) => boolean;
  isMonthPaid: (year: number, month: number) => boolean;
};

const HrContext = React.createContext<HrContextValue | null>(null);

export function HrProvider({ children }: { children: React.ReactNode }) {
  const { state: financeState, syncFinanceState } = useFinance();
  const [state, setState] = React.useState<HrState>(() => createInitialHrState());

  const value = React.useMemo<HrContextValue>(
    () => ({
      state,
      onboardEmployee: (input) => {
        const res = onboardEmployee(state, input);
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        setState(res.data.hrState);
        toast.success(`${input.fullName} added to People.`);
        return true;
      },
      updateChecklist: (employeeId, checklist) => {
        const res = updateEmployeeChecklist(state, employeeId, checklist);
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        setState(res.data.hrState);
        return true;
      },
      addAdjustment: (input) => {
        const res = addPayrollAdjustment(state, input);
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        setState(res.data.hrState);
        toast.success("Payroll adjustment saved.");
        return true;
      },
      payrollPreview: (year, month) => getPayrollPreview(state, financeState, year, month),
      isMonthPaid: (year, month) =>
        state.payrollRuns.some((r) => r.year === year && r.month === month && r.status === "paid"),
      markMonthPaid: (year, month) => {
        const res = markPayrollMonthPaid(state, financeState, year, month);
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        setState(res.data.hrState);
        if (res.data.financeState) {
          syncFinanceState(res.data.financeState);
        }
        const totalNet = res.data.hrState.payrollRuns
          .find((r) => r.year === year && r.month === month)
          ?.lines.reduce((s, l) => s + l.netPaise, 0);
        toast.success(
          `Payroll marked paid${totalNet !== undefined ? ` — total ${formatPaise(totalNet)}` : ""}.`,
        );
        return true;
      },
    }),
    [state, financeState, syncFinanceState],
  );

  return <HrContext.Provider value={value}>{children}</HrContext.Provider>;
}

export function useHr(): HrContextValue {
  const ctx = React.useContext(HrContext);
  if (!ctx) throw new Error("useHr must be used inside HrProvider");
  return ctx;
}