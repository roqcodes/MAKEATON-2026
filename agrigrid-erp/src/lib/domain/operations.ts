export type WorkOrderStatus =
  | "draft"
  | "scheduled"
  | "in_progress"
  | "paused"
  | "completed"
  | "cancelled"
  | "disputed";

export type WorkOrderEvent = {
  id: string;
  eventType:
    | "created"
    | "started"
    | "paused"
    | "resumed"
    | "meter_reading"
    | "measurement"
    | "dispute_flagged"
    | "dispute_resolved"
    | "fuel_logged"
    | "farmer_confirmed"
    | "completed"
    | "followup_suggested";
  summary: string;
  actor: string;
  recordedAt: string;
};

export type MeterReading = {
  id: string;
  workOrderId: string;
  machineId: string;
  readingType: "start" | "end";
  engineHours: number;
  capturedAt: string;
};

export type JobMeasurement = {
  areaAcres: number;
  farmerClaimedAcres?: number;
  idleMinutes: number;
  isDisputed: boolean;
  notes?: string;
};

export type FarmerConfirmation = {
  farmerName: string;
  method: "otp" | "signature" | "manual";
  otpVerified: boolean;
  confirmedAt: string;
};

export type FuelEntry = {
  id: string;
  workOrderId: string;
  machineId: string;
  machineName: string;
  liters: number;
  ratePerLiterInr: number;
  costInr: number;
  filledAt: string;
};

export type EvidenceItem = {
  id: string;
  storagePath: string;
  caption: string;
  uploadedAt: string;
};

export type StrawReaperFollowUp = {
  id: string;
  sourceWorkOrderId: string;
  sourceWorkOrderNo: string;
  customerName: string;
  villageName: string;
  fieldLabel: string;
  areaAcres: number;
  status: "suggested" | "booked" | "declined";
  createdAt: string;
};

export type WorkOrder = {
  id: string;
  workOrderNo: string;
  bookingNo: string;
  serviceCode: "SEED_DRILL" | "TRACTOR_ROTAVATOR" | "COMBINE" | "STRAW_REAPER";
  serviceName: string;
  customerName: string;
  customerPhone: string;
  villageName: string;
  fieldLabel: string;
  bookedAcres: number;
  machineId: string;
  machineName: string;
  assignedOperatorId?: string;
  operatorName: string;
  scheduledDate: string;
  status: WorkOrderStatus;
  pauseReason?: "rain" | "breakdown" | "operator_wait";
  meterStart?: number;
  meterEnd?: number;
  measurement?: JobMeasurement;
  farmerConfirmation?: FarmerConfirmation;
  evidence: EvidenceItem[];
  events: WorkOrderEvent[];
};

export type OperationsState = {
  workOrders: WorkOrder[];
  meterReadings: MeterReading[];
  fuelEntries: FuelEntry[];
  followUps: StrawReaperFollowUp[];
};

const ALLOWED_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  draft: ["scheduled", "cancelled"],
  scheduled: ["in_progress", "cancelled"],
  in_progress: ["paused", "disputed", "completed", "cancelled"],
  paused: ["in_progress", "cancelled"],
  disputed: ["in_progress", "completed"],
  completed: [],
  cancelled: [],
};

export function isValidWorkOrderTransition(from: WorkOrderStatus, to: WorkOrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Billing readiness gate:
 * A work order can only be flagged ready for Phase 05 invoicing when
 * it is completed, farmer-confirmed, and not disputed.
 */
export function isWorkOrderBillingReady(wo: WorkOrder): boolean {
  return (
    wo.status === "completed" &&
    Boolean(wo.farmerConfirmation) &&
    !wo.measurement?.isDisputed
  );
}
