/**
 * Application service boundaries (implement in feature phases).
 * Business logic must live here — not in React components.
 */

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

export interface BookingService {
  confirmBooking(bookingId: string): Promise<ServiceResult<{ status: string }>>;
  enqueueFairQueue(bookingId: string): Promise<ServiceResult<{ position: number }>>;
}

export interface SchedulingService {
  allocateResources(bookingId: string): Promise<ServiceResult<{ allocationId: string }>>;
  detectConflicts(range: { start: string; end: string; assetId: string }): Promise<ServiceResult<boolean>>;
}

export interface WorkOrderService {
  recordMeterReading(input: {
    workOrderId: string;
    assetId: string;
    readingType: "start" | "end";
    engineHours: number;
  }): Promise<ServiceResult<{ id: string }>>;
}

export interface FleetService {
  registerMachine(input: {
    name: string;
    category: "tractor" | "combine" | "straw_reaper";
    registrationNo: string;
    makeModel: string;
    yearOfPurchase: number;
    engineHours: number;
    serviceIntervalHours: number;
  }): Promise<ServiceResult<{ id: string }>>;
  updateHourMeterSnapshot(machineId: string, engineHours: number): Promise<ServiceResult<{ engineHours: number }>>;
  checkoutTool(input: {
    customerId: string;
    toolId: string;
    dueBackAt: string;
    depositInr: number;
    conditionGrade: string;
    notes?: string;
  }): Promise<ServiceResult<{ rentalId: string }>>;
  returnTool(input: {
    toolRentalId: string;
    conditionGrade: string;
    damageCodes: string[];
    manualDeductionInr?: number;
    notes?: string;
  }): Promise<ServiceResult<{ depositInsufficient: boolean; customerBalanceDueInr: number }>>;
  reportBreakdown(input: {
    machineId: string;
    severity: "low" | "medium" | "high" | "critical";
    description: string;
    workOrderRef?: string;
  }): Promise<ServiceResult<{ incidentId: string; notificationId: string }>>;
  completeMaintenance(input: {
    scheduleId: string;
    costInr: number;
    sparePartId?: string;
    sparePartQty?: number;
    notes?: string;
  }): Promise<ServiceResult<{ workOrderRef: string }>>;
  adjustPartsStock(input: {
    sparePartId: string;
    quantityDelta: number;
    reason: string;
  }): Promise<ServiceResult<{ quantityOnHand: number }>>;
}

export interface FinanceService {
  issueInvoiceFromWorkOrder(workOrderId: string): Promise<ServiceResult<{ invoiceId: string }>>;
}
