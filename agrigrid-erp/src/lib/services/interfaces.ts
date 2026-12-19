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

export interface FinanceService {
  issueInvoiceFromWorkOrder(workOrderId: string): Promise<ServiceResult<{ invoiceId: string }>>;
}