import { describe, expect, it } from "vitest";

import { inrToPaise } from "@/lib/domain/finance";
import type { EmployeeRecord } from "@/lib/domain/hr";
import { computePayslip, collectPaidTimeEntryIds } from "@/lib/domain/hr";

function baseEmployee(overrides: Partial<EmployeeRecord> = {}): EmployeeRecord {
  return {
    id: "emp-1",
    employeeCode: "DH-001",
    fullName: "Ramesh Yadav",
    role: "operator",
    employmentStatus: "active",
    joiningDate: "2026-01-01",
    baseSalaryPaise: inrToPaise(18000),
    overtimeRatePaise: inrToPaise(120),
    roleDetails: {
      kind: "operator",
      licenceNumber: "MP-123",
      licenceClass: "LMV",
      licenceExpiry: "2027-01-01",
      yearsExperience: 5,
      skills: ["seed-drill"],
    },
    onboardingChecklist: { photo: true, idProof: true, bankProof: true, drivingLicence: true },
    operatorId: "op-1",
    payComponents: [
      {
        id: "pc-1",
        kind: "allowance",
        code: "HRA",
        label: "HRA",
        amountPaise: inrToPaise(2000),
        isActive: true,
      },
    ],
    ...overrides,
  };
}

describe("computePayslip", () => {
  const year = 2026;
  const month = 12;

  it("includes approved operator hours in net pay", () => {
    const breakdown = computePayslip({
      employee: baseEmployee(),
      year,
      month,
      timeEntries: [
        {
          id: "te-1",
          operatorId: "op-1",
          operatorName: "Ramesh",
          workOrderRef: "WO-1",
          hoursHundredths: 800,
          ratePaisePerHour: inrToPaise(180),
          totalPaise: inrToPaise(1440),
          workedOn: "2026-12-16",
          status: "approved",
        },
      ],
      attendance: [],
      adjustments: [],
      paidTimeEntryIds: new Set(),
    });
    expect(breakdown.jobPayPaise).toBe(inrToPaise(1440));
    expect(breakdown.netPaise).toBe(
      inrToPaise(18000) + inrToPaise(2000) + inrToPaise(1440),
    );
  });

  it("excludes pending hours from net but lists them", () => {
    const breakdown = computePayslip({
      employee: baseEmployee(),
      year,
      month,
      timeEntries: [
        {
          id: "te-pending",
          operatorId: "op-1",
          operatorName: "Ramesh",
          workOrderRef: "WO-2",
          hoursHundredths: 400,
          ratePaisePerHour: inrToPaise(180),
          totalPaise: inrToPaise(720),
          workedOn: "2026-12-17",
          status: "pending",
        },
      ],
      attendance: [],
      adjustments: [],
      paidTimeEntryIds: new Set(),
    });
    expect(breakdown.jobPayPaise).toBe(0);
    expect(breakdown.pendingTimeEntryIds).toEqual(["te-pending"]);
  });

  it("excludes hours already on a paid payroll run", () => {
    const paid = collectPaidTimeEntryIds([
      {
        id: "run-1",
        year,
        month,
        status: "paid",
        lines: [
          {
            id: "line-1",
            employeeId: "emp-1",
            netPaise: inrToPaise(20000),
            timeEntryIds: ["te-paid"],
            breakdown: computePayslip({
              employee: baseEmployee(),
              year,
              month,
              timeEntries: [],
              attendance: [],
              adjustments: [],
              paidTimeEntryIds: new Set(),
            }),
          },
        ],
      },
    ]);
    const breakdown = computePayslip({
      employee: baseEmployee(),
      year,
      month,
      timeEntries: [
        {
          id: "te-paid",
          operatorId: "op-1",
          operatorName: "Ramesh",
          workOrderRef: "WO-3",
          hoursHundredths: 500,
          ratePaisePerHour: inrToPaise(180),
          totalPaise: inrToPaise(900),
          workedOn: "2026-12-10",
          status: "approved",
        },
      ],
      attendance: [],
      adjustments: [],
      paidTimeEntryIds: paid,
    });
    expect(breakdown.jobPayPaise).toBe(0);
    expect(breakdown.includedTimeEntryIds).toEqual([]);
  });

  it("applies bonus and extra deduction", () => {
    const breakdown = computePayslip({
      employee: baseEmployee(),
      year,
      month,
      timeEntries: [],
      attendance: [],
      adjustments: [
        {
          id: "adj-1",
          employeeId: "emp-1",
          year,
          month,
          kind: "bonus",
          label: "Festival",
          amountPaise: inrToPaise(1500),
        },
        {
          id: "adj-2",
          employeeId: "emp-1",
          year,
          month,
          kind: "deduction",
          label: "Advance recovery",
          amountPaise: inrToPaise(500),
        },
      ],
      paidTimeEntryIds: new Set(),
    });
    expect(breakdown.bonusPaise).toBe(inrToPaise(1500));
    expect(breakdown.netPaise).toBe(
      inrToPaise(18000) + inrToPaise(2000) + inrToPaise(1500) - inrToPaise(500),
    );
  });

  it("computes overtime above 208 hours", () => {
    const breakdown = computePayslip({
      employee: baseEmployee({ role: "accounts", operatorId: undefined }),
      year,
      month,
      timeEntries: [],
      attendance: [
        {
          id: "att-1",
          employeeId: "emp-1",
          workDate: "2026-12-02",
          hoursHundredths: 20900,
          isUnpaidLeave: false,
        },
      ],
      adjustments: [],
      paidTimeEntryIds: new Set(),
    });
    expect(breakdown.overtimePaise).toBe(inrToPaise(120));
  });

  it("deducts per unpaid leave day from base", () => {
    const breakdown = computePayslip({
      employee: baseEmployee({ role: "accounts", operatorId: undefined }),
      year,
      month,
      timeEntries: [],
      attendance: [
        {
          id: "att-leave",
          employeeId: "emp-1",
          workDate: "2026-12-05",
          hoursHundredths: 0,
          isUnpaidLeave: true,
        },
      ],
      adjustments: [],
      paidTimeEntryIds: new Set(),
    });
    expect(breakdown.leaveDeductionPaise).toBe(
      Math.round(inrToPaise(18000) / 26),
    );
  });
});