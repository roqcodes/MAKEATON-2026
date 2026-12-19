import type { FinanceState } from "@/lib/domain/finance";
import type { FleetState } from "@/lib/domain/fleet";
import type { HrState } from "@/lib/domain/hr";
import type { OperationsState } from "@/lib/domain/operations";
import type { OrchestrationState } from "@/lib/domain/orchestration";

export function createEmptyFleetState(): FleetState {
  return {
    machines: [],
    implements: [],
    compatibility: [],
    tools: [],
    customers: [],
    toolRentals: [],
    deposits: [],
    conditionReports: [],
    maintenanceSchedules: [],
    maintenanceWorkOrders: [],
    breakdowns: [],
    notifications: [],
    spareParts: [],
    inventoryMovements: [],
  };
}

export function createEmptyFinanceState(): FinanceState {
  return {
    orgTaxProfile: {
      label: "Organization default",
      farmHireTaxRateBps: 0,
    },
    rateCards: [],
    invoices: [],
    payments: [],
    allocations: [],
    deferredPromises: [],
    deposits: [],
    expenses: [],
    timeEntries: [],
    payouts: [],
    loans: [],
    subsidies: [],
    auditLog: [],
  };
}

export function createEmptyOperationsState(): OperationsState {
  return {
    workOrders: [],
    meterReadings: [],
    fuelEntries: [],
    followUps: [],
  };
}

export function createEmptyOrchestrationState(): OrchestrationState {
  return {
    bookings: [],
    statusHistory: [],
    confirmations: [],
    reservations: [],
    conflicts: [],
    operators: [],
    operatorUnavailability: [],
    villages: [],
    machines: [],
    implements: [],
    compatibility: [],
  };
}

export function createEmptyHrState(): HrState {
  return {
    employees: [],
    attendance: [],
    adjustments: [],
    payrollRuns: [],
  };
}