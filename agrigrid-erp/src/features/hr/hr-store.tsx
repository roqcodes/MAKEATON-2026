"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useFinance } from "@/features/finance/finance-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
import type { HrState, OnboardingChecklist } from "@/lib/domain/hr";
import { getPayrollPreview } from "@/lib/services/hr-service";
import type { ServiceResult } from "@/lib/services/interfaces";
import {
  addAdjustmentRecord,
  markPayrollPaidRecord,
  onboardEmployeeRecord,
  removeEmployeeRecord,
  updateChecklistRecord,
} from "@/lib/server/workspace-mutate";
import type { CompleteOnboardingInput, PayrollAdjustmentInput } from "@/lib/validation/hr";

type HrContextValue = {
  state: HrState;
  onboardEmployee: (input: CompleteOnboardingInput) => Promise<boolean>;
  removeEmployee: (employeeId: string) => Promise<boolean>;
  updateChecklist: (employeeId: string, checklist: OnboardingChecklist) => Promise<boolean>;
  addAdjustment: (input: PayrollAdjustmentInput) => Promise<boolean>;
  payrollPreview: (year: number, month: number) => ReturnType<typeof getPayrollPreview>;
  markMonthPaid: (year: number, month: number) => Promise<boolean>;
  isMonthPaid: (year: number, month: number) => boolean;
};

const HrContext = React.createContext<HrContextValue | null>(null);

export function HrProvider({ children }: { children: React.ReactNode }) {
  const initial = useWorkspace().hr;
  const router = useRouter();
  const { state: financeState } = useFinance();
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

  const value = React.useMemo<HrContextValue>(
    () => ({
      state,
      onboardEmployee: (input) => persist(onboardEmployeeRecord(input), `${input.fullName} saved.`),
      removeEmployee: (employeeId) => persist(removeEmployeeRecord(employeeId), "Staff member removed."),
      updateChecklist: (employeeId, checklist) =>
        persist(updateChecklistRecord(employeeId, checklist), "Checklist saved."),
      addAdjustment: (input) => persist(addAdjustmentRecord(input), "Payroll adjustment saved."),
      payrollPreview: (year, month) => getPayrollPreview(state, financeState, year, month),
      isMonthPaid: (year, month) =>
        state.payrollRuns.some((r) => r.year === year && r.month === month && r.status === "paid"),
      markMonthPaid: (year, month) => persist(markPayrollPaidRecord(year, month), "Payroll month marked paid."),
    }),
    [state, financeState, persist],
  );

  return <HrContext.Provider value={value}>{children}</HrContext.Provider>;
}

export function useHr(): HrContextValue {
  const ctx = React.useContext(HrContext);
  if (!ctx) throw new Error("useHr must be used inside HrProvider");
  return ctx;
}
