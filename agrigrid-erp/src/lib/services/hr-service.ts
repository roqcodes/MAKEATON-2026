import type { FinanceState } from "@/lib/domain/finance";
import { inrToPaise } from "@/lib/domain/finance";
import {
  collectPaidTimeEntryIds,
  computePayslip,
  isChecklistComplete,
  type EmployeeRecord,
  type HrState,
} from "@/lib/domain/hr";
import type { ServiceResult } from "@/lib/services/interfaces";
import { markTimeEntriesPaid } from "@/lib/services/finance-service";
import type { CompleteOnboardingInput, PayrollAdjustmentInput } from "@/lib/validation/hr";
import { completeOnboardingSchema, payrollAdjustmentSchema } from "@/lib/validation/hr";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export type HrTransition<T> = ServiceResult<{ hrState: HrState; financeState?: FinanceState; result: T }>;

export function onboardEmployee(
  hrState: HrState,
  input: CompleteOnboardingInput,
): HrTransition<{ employeeId: string }> {
  const parsed = completeOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION", message: parsed.error.message } };
  }
  const data = parsed.data;
  const nextCode = `DH-${String(hrState.employees.length + 1).padStart(3, "0")}`;
  const employeeId = makeId("emp");

  const operatorId =
    data.role === "operator"
      ? makeId("op")
      : undefined;

  const employmentStatus = isChecklistComplete(data.role, data.onboardingChecklist)
    ? "active"
    : "onboarding";

  const payComponents = data.payComponents.map((pc, idx) => ({
    id: makeId(`pc-${idx}`),
    kind: pc.kind,
    code: pc.code,
    label: pc.label,
    amountPaise: inrToPaise(pc.amountInr),
    isActive: true,
  }));

  const employee: EmployeeRecord = {
    id: employeeId,
    employeeCode: nextCode,
    fullName: data.fullName,
    email: data.email || undefined,
    phone: data.phone,
    role: data.role,
    employmentStatus,
    joiningDate: data.joiningDate,
    avatarDataUrl: data.avatarDataUrl,
    baseSalaryPaise: inrToPaise(data.baseSalaryInr),
    overtimeRatePaise: inrToPaise(data.overtimeRateInr),
    bankAccountLast4: data.bankAccountLast4 || undefined,
    upiId: data.upiId,
    emergencyContactName: undefined,
    emergencyContactPhone: undefined,
    roleDetails: data.roleDetails,
    onboardingChecklist: data.onboardingChecklist,
    operatorId,
    payComponents,
  };

  return {
    ok: true,
    data: {
      hrState: { ...hrState, employees: [employee, ...hrState.employees] },
      result: { employeeId },
    },
  };
}

export function updateEmployeeChecklist(
  hrState: HrState,
  employeeId: string,
  checklist: EmployeeRecord["onboardingChecklist"],
): HrTransition<{ employmentStatus: EmployeeRecord["employmentStatus"] }> {
  const employee = hrState.employees.find((e) => e.id === employeeId);
  if (!employee) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Employee not found." } };
  }
  const employmentStatus = isChecklistComplete(employee.role, checklist)
    ? "active"
    : employee.employmentStatus === "exited"
      ? "exited"
      : "onboarding";

  return {
    ok: true,
    data: {
      hrState: {
        ...hrState,
        employees: hrState.employees.map((e) =>
          e.id === employeeId ? { ...e, onboardingChecklist: checklist, employmentStatus } : e,
        ),
      },
      result: { employmentStatus },
    },
  };
}

export function addPayrollAdjustment(
  hrState: HrState,
  input: PayrollAdjustmentInput,
): HrTransition<{ adjustmentId: string }> {
  const parsed = payrollAdjustmentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION", message: parsed.error.message } };
  }
  const data = parsed.data;
  if (!hrState.employees.some((e) => e.id === data.employeeId)) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Employee not found." } };
  }

  const adjustment = {
    id: makeId("adj"),
    employeeId: data.employeeId,
    year: data.year,
    month: data.month,
    kind: data.kind,
    label: data.label,
    amountPaise: inrToPaise(data.amountInr),
  };

  return {
    ok: true,
    data: {
      hrState: { ...hrState, adjustments: [...hrState.adjustments, adjustment] },
      result: { adjustmentId: adjustment.id },
    },
  };
}

export function markPayrollMonthPaid(
  hrState: HrState,
  financeState: FinanceState,
  year: number,
  month: number,
): HrTransition<{ timeEntriesClosed: number }> {
  const existing = hrState.payrollRuns.find((r) => r.year === year && r.month === month);
  if (existing?.status === "paid") {
    return { ok: false, error: { code: "ALREADY_PAID", message: "This month is already marked paid." } };
  }

  const paidTimeEntryIds = collectPaidTimeEntryIds(hrState.payrollRuns);
  const activeEmployees = hrState.employees.filter((e) => e.employmentStatus === "active");

  const lines = activeEmployees.map((employee) => {
    const breakdown = computePayslip({
      employee,
      year,
      month,
      timeEntries: financeState.timeEntries,
      attendance: hrState.attendance,
      adjustments: hrState.adjustments,
      paidTimeEntryIds,
    });
    return {
      id: makeId("pline"),
      employeeId: employee.id,
      breakdown,
      netPaise: breakdown.netPaise,
      timeEntryIds: breakdown.includedTimeEntryIds,
    };
  });

  const allTimeEntryIds = lines.flatMap((l) => l.timeEntryIds);
  const paidFinance = markTimeEntriesPaid(financeState, allTimeEntryIds);
  if (!paidFinance.ok) {
    return { ok: false, error: paidFinance.error };
  }

  const runId = existing?.id ?? makeId("prun");
  const run = {
    id: runId,
    year,
    month,
    status: "paid" as const,
    paidAt: new Date().toISOString(),
    lines,
  };

  const payrollRuns = existing
    ? hrState.payrollRuns.map((r) => (r.id === runId ? run : r))
    : [...hrState.payrollRuns, run];

  return {
    ok: true,
    data: {
      hrState: { ...hrState, payrollRuns },
      financeState: paidFinance.data,
      result: { timeEntriesClosed: allTimeEntryIds.length },
    },
  };
}

export function getPayrollPreview(
  hrState: HrState,
  financeState: FinanceState,
  year: number,
  month: number,
) {
  const paidTimeEntryIds = collectPaidTimeEntryIds(hrState.payrollRuns);
  const activeEmployees = hrState.employees.filter((e) => e.employmentStatus === "active");

  return activeEmployees.map((employee) => ({
    employee,
    breakdown: computePayslip({
      employee,
      year,
      month,
      timeEntries: financeState.timeEntries,
      attendance: hrState.attendance,
      adjustments: hrState.adjustments,
      paidTimeEntryIds,
    }),
  }));
}