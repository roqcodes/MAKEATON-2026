import {
  damageCodes,
  type AssetStatus,
  type BreakdownSeverity,
  type BreakdownStatus,
  type ConditionGrade,
  type MachineCategory,
  type ToolRentalStatus,
} from "@/lib/domain/status";

// ---------------------------------------------------------------------------
// Core Fleet Types (aligned with Phase 00 + Phase 04 SQL schema)
// ---------------------------------------------------------------------------

export type Machine = {
  id: string;
  name: string;
  category: MachineCategory;
  registrationNo: string;
  makeModel: string;
  yearOfPurchase: number;
  status: AssetStatus;
  engineHours: number;
  lastServiceEngineHours: number;
  serviceIntervalHours: number;
  lastMeterReadingAt: string;
  listRateInr?: number;
  pricingUnit?: "hour" | "acre" | "day" | "fixed";
  imageDataUrl?: string;
  imageUrl?: string;
};

export type Implement = {
  id: string;
  name: string;
  category: "seed_drill" | "rotavator" | "trolley" | "other";
  registrationNo: string;
  makeModel: string;
  status: AssetStatus;
};

export type CompatibilityPair = {
  machineId: string;
  implementId: string;
};

export type ToolItem = {
  id: string;
  sku: string;
  name: string;
  category: "sprayer" | "pump" | "other";
  qtyTotal: number;
  qtyAvailable: number;
  dailyRateInr: number;
  defaultDepositInr: number;
  imageDataUrl?: string;
  imageUrl?: string;
};

export type CustomerRef = {
  id: string;
  displayName: string;
  village: string;
  phone: string;
};

export type DepositRecord = {
  id: string;
  toolRentalId: string;
  amountInr: number;
  deductedInr: number;
  refundDueInr: number;
  customerBalanceDueInr: number;
  status: "held" | "pending_settlement" | "partially_refunded" | "refunded" | "forfeited";
  createdAt: string;
};

export type ConditionReport = {
  id: string;
  toolRentalId: string;
  phase: "checkout" | "return";
  conditionGrade: ConditionGrade;
  damageCodes: string[];
  notes: string;
  damageDeductionInr: number;
  photoUrl?: string;
  recordedAt: string;
};

export type ToolRental = {
  id: string;
  rentalNo: string;
  toolId: string;
  customerId: string;
  status: ToolRentalStatus;
  dailyRateInr: number;
  depositInr: number;
  checkedOutAt: string;
  dueBackAt: string;
  returnedAt?: string;
  lateFeeInr: number;
};

export type MaintenanceSchedule = {
  id: string;
  machineId: string;
  taskName: string;
  intervalEngineHours: number;
  lastServiceEngineHours: number;
  isActive: boolean;
};

export type MaintenanceWorkOrder = {
  id: string;
  workOrderRef: string;
  scheduleId?: string;
  machineId: string;
  taskName: string;
  engineHoursAtService: number;
  costInr: number;
  sparePartId?: string;
  sparePartQty?: number;
  notes: string;
  status: "due" | "in_progress" | "completed";
  performedAt: string;
};

export type BreakdownIncident = {
  id: string;
  incidentNo: string;
  machineId: string;
  workOrderRef?: string;
  severity: BreakdownSeverity;
  status: BreakdownStatus;
  description: string;
  reportedByRole: string;
  reportedAt: string;
  mechanicNotifiedAt: string;
  resolvedAt?: string;
  resolutionNotes?: string;
};

export type FleetNotification = {
  id: string;
  channel: "in_app" | "sms" | "whatsapp";
  targetRole: "mechanic" | "manager";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export type SparePart = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
};

export type InventoryMovement = {
  id: string;
  sparePartId: string;
  quantityDelta: number;
  reason: string;
  referenceId?: string;
  createdAt: string;
};

export type FleetState = {
  machines: Machine[];
  implements: Implement[];
  compatibility: CompatibilityPair[];
  tools: ToolItem[];
  customers: CustomerRef[];
  toolRentals: ToolRental[];
  deposits: DepositRecord[];
  conditionReports: ConditionReport[];
  maintenanceSchedules: MaintenanceSchedule[];
  maintenanceWorkOrders: MaintenanceWorkOrder[];
  breakdowns: BreakdownIncident[];
  notifications: FleetNotification[];
  spareParts: SparePart[];
  inventoryMovements: InventoryMovement[];
};

// ---------------------------------------------------------------------------
// Pure Business Rules
// ---------------------------------------------------------------------------

/**
 * Validates whether a machine and implement can be paired together.
 * Business rule: Combines and self-propelled straw reapers cannot be paired
 * with tractor-mounted implements such as seed drills or rotavators.
 */
export function validateCompatibility(
  machine: Pick<Machine, "id" | "category" | "name">,
  implement: Pick<Implement, "id" | "category" | "name">,
  matrix: CompatibilityPair[],
): { valid: boolean; reason?: string } {
  if (machine.category !== "tractor") {
    return {
      valid: false,
      reason: `${machine.name} (${machine.category}) cannot tow tractor implement ${implement.name}.`,
    };
  }

  const matched = matrix.some(
    (pair) => pair.machineId === machine.id && pair.implementId === implement.id,
  );
  if (!matched) {
    return {
      valid: false,
      reason: `${machine.name} is not marked compatible with ${implement.name} in the compatibility matrix.`,
    };
  }

  return { valid: true };
}

export function isPairInMatrix(
  machineId: string,
  implementId: string,
  matrix: CompatibilityPair[],
): boolean {
  return matrix.some(
    (pair) => pair.machineId === machineId && pair.implementId === implementId,
  );
}

export const MAINTENANCE_DUE_SOON_THRESHOLD_PCT = 80;

export type MaintenanceDueStatus = "due" | "due_soon" | "ok";

/**
 * Calculates engine-hour maintenance status from cumulative meter readings.
 * Rules:
 * - due: current_hours - last_service_hours >= interval (progressPct >= 100)
 * - due_soon: not due, and progressPct >= MAINTENANCE_DUE_SOON_THRESHOLD_PCT (80%)
 * - ok: below threshold
 */
export function calculateMaintenanceDue(
  currentHours: number,
  lastServiceHours: number,
  intervalHours: number,
): {
  hoursSinceService: number;
  hoursRemaining: number;
  overdueBy: number;
  progressPct: number;
  isDue: boolean;
  isDueSoon: boolean;
  status: MaintenanceDueStatus;
} {
  const safeInterval = Math.max(intervalHours, 1);
  const hoursSinceService = Math.max(0, Number((currentHours - lastServiceHours).toFixed(2)));
  const rawRemaining = Number((safeInterval - hoursSinceService).toFixed(2));
  const isDue = hoursSinceService >= safeInterval;
  const overdueBy = isDue ? Number((hoursSinceService - safeInterval).toFixed(2)) : 0;
  const hoursRemaining = Math.max(0, rawRemaining);
  const progressPct = Math.min(100, Math.round((hoursSinceService / safeInterval) * 100));
  const isDueSoon = !isDue && progressPct >= MAINTENANCE_DUE_SOON_THRESHOLD_PCT;
  const status: MaintenanceDueStatus = isDue ? "due" : isDueSoon ? "due_soon" : "ok";

  return { hoursSinceService, hoursRemaining, overdueBy, progressPct, isDue, isDueSoon, status };
}

/**
 * Checks whether an unreturned tool rental has passed its due timestamp.
 */
export function isRentalOverdue(
  dueBackAt: string,
  status: ToolRentalStatus,
  now: Date = new Date(),
): boolean {
  if (status === "returned" || status === "cancelled" || status === "lost") {
    return false;
  }
  return new Date(dueBackAt).getTime() < now.getTime();
}

/**
 * Calculates suggested damage deduction from selected codes plus any override,
 * and flags when the deposit is insufficient (balance moves to customer account in Phase 05).
 */
export function calculateDamageDeduction(
  depositInr: number,
  selectedCodes: string[],
  manualExtraInr = 0,
): {
  deductionInr: number;
  depositRefundInr: number;
  customerBalanceDueInr: number;
  depositInsufficient: boolean;
} {
  const codeSum = selectedCodes.reduce((sum, code) => {
    const match = damageCodes.find((d) => d.code === code);
    return sum + (match?.defaultFeeInr ?? 0);
  }, 0);

  const deductionInr = Math.max(0, Math.round((codeSum + Math.max(0, manualExtraInr)) * 100) / 100);
  const depositRefundInr = Math.max(0, Number((depositInr - deductionInr).toFixed(2)));
  const customerBalanceDueInr = Math.max(0, Number((deductionInr - depositInr).toFixed(2)));

  return {
    deductionInr,
    depositRefundInr,
    customerBalanceDueInr,
    depositInsufficient: deductionInr > depositInr,
  };
}

export function isLowStock(quantityOnHand: number, reorderLevel: number): boolean {
  return quantityOnHand <= reorderLevel;
}

export function isMachineAvailableForBooking(status: AssetStatus): boolean {
  return status === "available";
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
