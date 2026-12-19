import type { OrgRole } from "@/lib/auth/guards";
import type { OperatorSkill } from "@/lib/domain/orchestration";
import { inrToPaise, type OperatorTimeEntry, type Paise } from "@/lib/domain/finance";

export type EmploymentStatus = "invited" | "onboarding" | "active" | "on_leave" | "exited";

export type OnboardingChecklist = {
  photo: boolean;
  idProof: boolean;
  bankProof: boolean;
  drivingLicence?: boolean;
};

export type OperatorRoleDetails = {
  kind: "operator";
  licenceNumber: string;
  licenceClass: string;
  licenceExpiry: string;
  yearsExperience: number;
  skills: OperatorSkill[];
  homeVillageId?: string;
};

export type MechanicRoleDetails = {
  kind: "mechanic";
  tradeCertificateNo: string;
  specialisation: "engine" | "hydraulics" | "electrical";
  yearsExperience: number;
};

export type DispatcherRoleDetails = {
  kind: "dispatcher";
  languages: string[];
  shift: "day" | "night" | "flex";
};

export type OfficeRoleDetails = {
  kind: "office";
  designation: string;
};

export type RoleDetails =
  | OperatorRoleDetails
  | MechanicRoleDetails
  | DispatcherRoleDetails
  | OfficeRoleDetails;

export type PayComponentKind = "allowance" | "deduction";

export type EmployeePayComponent = {
  id: string;
  kind: PayComponentKind;
  code: string;
  label: string;
  amountPaise: Paise;
  isActive: boolean;
};

export type EmployeeAttendanceRow = {
  id: string;
  employeeId: string;
  workDate: string;
  hoursHundredths: number;
  isUnpaidLeave: boolean;
};

export type PayrollAdjustment = {
  id: string;
  employeeId: string;
  year: number;
  month: number;
  kind: "bonus" | "deduction";
  label: string;
  amountPaise: Paise;
};

export type EmployeeRecord = {
  id: string;
  employeeCode: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: OrgRole;
  employmentStatus: EmploymentStatus;
  joiningDate: string;
  avatarDataUrl?: string;
  baseSalaryPaise: Paise;
  overtimeRatePaise: Paise;
  bankAccountLast4?: string;
  upiId?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  roleDetails: RoleDetails;
  onboardingChecklist: OnboardingChecklist;
  operatorId?: string;
  payComponents: EmployeePayComponent[];
};

export type PayrollRunRecord = {
  id: string;
  year: number;
  month: number;
  status: "draft" | "paid";
  paidAt?: string;
  lines: PayrollLineRecord[];
};

export type PayrollLineRecord = {
  id: string;
  employeeId: string;
  breakdown: PayslipBreakdown;
  netPaise: Paise;
  timeEntryIds: string[];
};

export type PayslipLineItem = {
  code: string;
  label: string;
  amountPaise: Paise;
};

export type PayslipBreakdown = {
  basePaise: Paise;
  allowancesPaise: Paise;
  jobPayPaise: Paise;
  overtimePaise: Paise;
  bonusPaise: Paise;
  deductionsPaise: Paise;
  leaveDeductionPaise: Paise;
  netPaise: Paise;
  items: PayslipLineItem[];
  pendingTimeEntryIds: string[];
  includedTimeEntryIds: string[];
};

export type HrState = {
  employees: EmployeeRecord[];
  attendance: EmployeeAttendanceRow[];
  adjustments: PayrollAdjustment[];
  payrollRuns: PayrollRunRecord[];
};

export const STANDARD_MONTH_HOURS = 208;
export const WORKING_DAYS_PER_MONTH = 26;

export function defaultRoleDetails(role: OrgRole): RoleDetails {
  if (role === "operator") {
    return {
      kind: "operator",
      licenceNumber: "",
      licenceClass: "LMV-TRACTOR",
      licenceExpiry: "",
      yearsExperience: 0,
      skills: [],
    };
  }
  if (role === "mechanic") {
    return {
      kind: "mechanic",
      tradeCertificateNo: "",
      specialisation: "engine",
      yearsExperience: 0,
    };
  }
  if (role === "dispatcher") {
    return { kind: "dispatcher", languages: ["hi"], shift: "day" };
  }
  return { kind: "office", designation: role };
}

export function requiredChecklistForRole(role: OrgRole): OnboardingChecklist {
  const base: OnboardingChecklist = { photo: false, idProof: false, bankProof: false };
  if (role === "operator") return { ...base, drivingLicence: false };
  return base;
}

export function isChecklistComplete(role: OrgRole, checklist: OnboardingChecklist): boolean {
  const req = requiredChecklistForRole(role);
  if (!checklist.photo || !checklist.idProof || !checklist.bankProof) return false;
  if (req.drivingLicence && !checklist.drivingLicence) return false;
  return true;
}

export function licenceExpiryWarning(expiryIso: string, now = new Date()): boolean {
  if (!expiryIso) return false;
  const exp = new Date(expiryIso);
  if (Number.isNaN(exp.getTime())) return false;
  const days = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return days <= 30;
}

function monthBounds(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

function dateInRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function computePayslip(input: {
  employee: EmployeeRecord;
  year: number;
  month: number;
  timeEntries: OperatorTimeEntry[];
  attendance: EmployeeAttendanceRow[];
  adjustments: PayrollAdjustment[];
  paidTimeEntryIds: Set<string>;
}): PayslipBreakdown {
  const { employee, year, month } = input;
  const { start, end } = monthBounds(year, month);

  const basePaise = employee.baseSalaryPaise;

  const activeComponents = employee.payComponents.filter((c) => c.isActive);
  const allowancePaise = activeComponents
    .filter((c) => c.kind === "allowance")
    .reduce((s, c) => s + c.amountPaise, 0);
  const standingDeductionPaise = activeComponents
    .filter((c) => c.kind === "deduction")
    .reduce((s, c) => s + c.amountPaise, 0);

  const periodAdjustments = input.adjustments.filter(
    (a) => a.employeeId === employee.id && a.year === year && a.month === month,
  );
  const bonusPaise = periodAdjustments
    .filter((a) => a.kind === "bonus")
    .reduce((s, a) => s + a.amountPaise, 0);
  const extraDeductionPaise = periodAdjustments
    .filter((a) => a.kind === "deduction")
    .reduce((s, a) => s + a.amountPaise, 0);

  const operatorEntries =
    employee.operatorId && employee.role === "operator"
      ? input.timeEntries.filter((te) => te.operatorId === employee.operatorId)
      : [];

  const inMonth = operatorEntries.filter((te) => dateInRange(te.workedOn, start, end));
  const pendingTimeEntryIds = inMonth.filter((te) => te.status === "pending").map((te) => te.id);

  const approvedForPay = inMonth.filter(
    (te) => te.status === "approved" && !input.paidTimeEntryIds.has(te.id),
  );
  const includedTimeEntryIds = approvedForPay.map((te) => te.id);
  const jobPayPaise = approvedForPay.reduce((s, te) => s + te.totalPaise, 0);

  const monthAttendance = input.attendance.filter(
    (a) => a.employeeId === employee.id && dateInRange(a.workDate, start, end),
  );
  const unpaidLeaveDays = monthAttendance.filter((a) => a.isUnpaidLeave).length;
  const leaveDeductionPaise =
    unpaidLeaveDays > 0
      ? Math.round((basePaise / WORKING_DAYS_PER_MONTH) * unpaidLeaveDays)
      : 0;

  const totalHoursHundredths = monthAttendance
    .filter((a) => !a.isUnpaidLeave)
    .reduce((s, a) => s + a.hoursHundredths, 0);
  const standardHundredths = STANDARD_MONTH_HOURS * 100;
  const overtimeHundredths = Math.max(0, totalHoursHundredths - standardHundredths);
  const overtimeHours = overtimeHundredths / 100;
  const overtimePaise = Math.round(overtimeHours * employee.overtimeRatePaise);

  const deductionsPaise = standingDeductionPaise + extraDeductionPaise;

  const netPaise =
    basePaise +
    allowancePaise +
    jobPayPaise +
    overtimePaise +
    bonusPaise -
    deductionsPaise -
    leaveDeductionPaise;

  const items: PayslipLineItem[] = [
    { code: "BASE", label: "Monthly base", amountPaise: basePaise },
    ...activeComponents
      .filter((c) => c.kind === "allowance")
      .map((c) => ({ code: c.code, label: c.label, amountPaise: c.amountPaise })),
    ...(jobPayPaise > 0
      ? [{ code: "JOB_HOURS", label: "Approved field hours", amountPaise: jobPayPaise }]
      : []),
    ...(overtimePaise > 0
      ? [{ code: "OT", label: "Overtime", amountPaise: overtimePaise }]
      : []),
    ...periodAdjustments
      .filter((a) => a.kind === "bonus")
      .map((a) => ({ code: "BONUS", label: a.label, amountPaise: a.amountPaise })),
    ...activeComponents
      .filter((c) => c.kind === "deduction")
      .map((c) => ({ code: c.code, label: c.label, amountPaise: -c.amountPaise })),
    ...periodAdjustments
      .filter((a) => a.kind === "deduction")
      .map((a) => ({ code: "DED", label: a.label, amountPaise: -a.amountPaise })),
    ...(leaveDeductionPaise > 0
      ? [
          {
            code: "LEAVE",
            label: `Unpaid leave (${unpaidLeaveDays} day${unpaidLeaveDays === 1 ? "" : "s"})`,
            amountPaise: -leaveDeductionPaise,
          },
        ]
      : []),
  ];

  return {
    basePaise,
    allowancesPaise: allowancePaise,
    jobPayPaise,
    overtimePaise,
    bonusPaise,
    deductionsPaise,
    leaveDeductionPaise,
    netPaise,
    items,
    pendingTimeEntryIds,
    includedTimeEntryIds,
  };
}

export function collectPaidTimeEntryIds(runs: PayrollRunRecord[]): Set<string> {
  const ids = new Set<string>();
  for (const run of runs) {
    if (run.status !== "paid") continue;
    for (const line of run.lines) {
      for (const id of line.timeEntryIds) ids.add(id);
    }
  }
  return ids;
}

export function paiseFromInrString(value: string): Paise {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return inrToPaise(n);
}