import { validateCompatibility, type CompatibilityPair, type Implement, type Machine } from "@/lib/domain/fleet";
import type { BookingStatus } from "@/lib/domain/status";

// ---------------------------------------------------------------------------
// Types (aligned with Phase 02 SQL migration)
// ---------------------------------------------------------------------------

export type PricingUnit = "hour" | "acre" | "day" | "fixed";

export type ServiceKind =
  | "SEED_DRILL"
  | "TRACTOR_ROTAVATOR"
  | "COMBINE"
  | "STRAW_REAPER";

export type BookingRecord = {
  id: string;
  bookingNo: string;
  serviceRequestId?: string;
  customerId: string;
  customerName: string;
  farmerGroupLabel?: string;
  groupDiscountBps: number;
  villageId: string;
  villageName: string;
  fieldLabel: string;
  areaAcres: number;
  serviceCode: ServiceKind;
  serviceName: string;
  season: string;
  status: BookingStatus;
  pricingUnit: PricingUnit;
  baseRateInr: number;
  agreedRateInr: number;
  estimatedQuantity: number;
  queuePosition?: number;
  confirmedAt?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  travelBufferMinutes: number;
  weatherNote?: string;
  workOrderDraftNo?: string;
  notes?: string;
  source?: string;
  assetId?: string;
  preferredDate?: string;
  preferredTimeWindow?: string;
  gateNote?: string;
  createdAt: string;
};

export type BookingStatusHistoryEntry = {
  id: string;
  bookingId: string;
  bookingNo: string;
  fromStatus?: BookingStatus;
  toStatus: BookingStatus;
  reason: string;
  actor: string;
  createdAt: string;
};

export type BookingConfirmationEntry = {
  id: string;
  bookingId: string;
  bookingNo: string;
  locale: "hi";
  channel: "whatsapp_manual" | "sms_manual";
  messageText: string;
  sentAt: string;
};

export type ResourceReservation = {
  id: string;
  bookingId: string;
  bookingNo: string;
  machineId: string;
  implementId?: string;
  operatorId?: string;
  startsAt: string;
  endsAt: string;
  travelBufferMinutes: number;
};

export type SchedulingConflictLog = {
  id: string;
  bookingId: string;
  resourceType: "machine" | "implement" | "operator";
  resourceLabel: string;
  requestedStart: string;
  requestedEnd: string;
  reason: string;
  detectedAt: string;
};

export type OperatorSkill =
  | "seed-drill"
  | "rotavator"
  | "combine-certified"
  | "straw-reaper"
  | "night-shift";

export type OperatorRecord = {
  id: string;
  displayName: string;
  phone: string;
  homeVillageId: string;
  hourlyRateInr: number;
  skills: OperatorSkill[];
  isActive: boolean;
};

export type OperatorUnavailableSlot = {
  id: string;
  operatorId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
};

export type OrchestrationVillage = {
  id: string;
  name: string;
  district: string;
  travelMinutesFromYard: number;
};

export type OrchestrationState = {
  bookings: BookingRecord[];
  statusHistory: BookingStatusHistoryEntry[];
  confirmations: BookingConfirmationEntry[];
  reservations: ResourceReservation[];
  conflicts: SchedulingConflictLog[];
  operators: OperatorRecord[];
  operatorUnavailability: OperatorUnavailableSlot[];
  villages: OrchestrationVillage[];
  machines: Machine[];
  implements: Implement[];
  compatibility: CompatibilityPair[];
};

export const DEFAULT_INTER_JOB_BUFFER_MINUTES = 15;

export const SERVICE_RATE_CARD: Record<
  ServiceKind,
  { name: string; unit: PricingUnit; baseRateInr: number; hiName: string }
> = {
  SEED_DRILL: { name: "Seed Drill", unit: "acre", baseRateInr: 900, hiName: "सीड ड्रिल" },
  TRACTOR_ROTAVATOR: {
    name: "Tractor + Rotavator",
    unit: "hour",
    baseRateInr: 1000,
    hiName: "ट्रैक्टर + रोटावेटर",
  },
  COMBINE: { name: "Combine Harvester", unit: "acre", baseRateInr: 2000, hiName: "कंबाइन हार्वेस्टर" },
  STRAW_REAPER: { name: "Straw Reaper", unit: "acre", baseRateInr: 1200, hiName: "स्ट्रॉ रीपर" },
};

// ---------------------------------------------------------------------------
// Pure Business Rules
// ---------------------------------------------------------------------------

/**
 * Transparent FIFO queue comparator:
 * 1) Lower queuePosition served first
 * 2) Tie-breaker: earlier confirmedAt timestamp
 * 3) Tie-breaker: earlier createdAt timestamp
 */
export function compareQueueOrder(a: BookingRecord, b: BookingRecord): number {
  const posA = a.queuePosition ?? Number.MAX_SAFE_INTEGER;
  const posB = b.queuePosition ?? Number.MAX_SAFE_INTEGER;
  if (posA !== posB) return posA - posB;

  const confA = a.confirmedAt ? new Date(a.confirmedAt).getTime() : Number.MAX_SAFE_INTEGER;
  const confB = b.confirmedAt ? new Date(b.confirmedAt).getTime() : Number.MAX_SAFE_INTEGER;
  if (confA !== confB) return confA - confB;

  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
}

/**
 * Computes quote rate applying optional farmer group discount (basis points).
 * 500 bps = 5% discount.
 */
export function computeQuoteWithGroupPricing(
  baseRateInr: number,
  quantity: number,
  discountBps = 0,
): { finalRateInr: number; totalInr: number; discountInr: number } {
  const safeBps = Math.max(0, Math.min(discountBps, 5000));
  const finalRateInr = Math.round(baseRateInr * (1 - safeBps / 10000));
  const totalInr = Math.round(finalRateInr * Math.max(0, quantity));
  const baseTotal = Math.round(baseRateInr * Math.max(0, quantity));
  return {
    finalRateInr,
    totalInr,
    discountInr: Math.max(0, baseTotal - totalInr),
  };
}

/**
 * Suggests travel buffer minutes from village metadata + default inter-job buffer.
 */
export function suggestTravelBuffer(
  villageId: string,
  villages: OrchestrationVillage[],
  prevVillageId?: string,
  interJobBufferMinutes = DEFAULT_INTER_JOB_BUFFER_MINUTES,
): { bufferMinutes: number; explanation: string } {
  const target = villages.find((v) => v.id === villageId);
  if (!target) {
    return {
      bufferMinutes: 30,
      explanation: "Default 30 min buffer (village metadata unavailable).",
    };
  }

  if (!prevVillageId || prevVillageId === villageId) {
    const mins = target.travelMinutesFromYard;
    return {
      bufferMinutes: mins,
      explanation: `${mins} min from yard to ${target.name}.`,
    };
  }

  const prev = villages.find((v) => v.id === prevVillageId);
  const travel = prev
    ? Math.max(20, Math.round((prev.travelMinutesFromYard + target.travelMinutesFromYard) / 2))
    : target.travelMinutesFromYard;
  const total = travel + interJobBufferMinutes;

  return {
    bufferMinutes: total,
    explanation: `${travel} min (${prev?.name ?? "yard"} → ${target.name}) + ${interJobBufferMinutes} min turnaround.`,
  };
}

/**
 * Checks whether two time intervals overlap using half-open [start, end) semantics.
 */
export function rangesOverlap(
  aStartIso: string,
  aEndIso: string,
  bStartIso: string,
  bEndIso: string,
  bufferMinutes = 0,
): boolean {
  const bufferMs = Math.max(0, bufferMinutes) * 60_000;
  const aStart = new Date(aStartIso).getTime() - bufferMs;
  const aEnd = new Date(aEndIso).getTime();
  const bStart = new Date(bStartIso).getTime();
  const bEnd = new Date(bEndIso).getTime();
  return aStart < bEnd && bStart < aEnd;
}

export function checkCompatibility(
  machineId: string,
  implementId: string | undefined,
  machines: Machine[],
  implementsList: Implement[],
  compatibility: CompatibilityPair[],
): { valid: boolean; reason?: string } {
  const machine = machines.find((m) => m.id === machineId);
  if (!machine) return { valid: false, reason: "Selected machine not found." };
  if (machine.status === "breakdown" || machine.status === "retired") {
    return {
      valid: false,
      reason: `${machine.name} is currently ${machine.status.toUpperCase()} and cannot be scheduled.`,
    };
  }
  if (!implementId) return { valid: true };

  const implement = implementsList.find((i) => i.id === implementId);
  if (!implement) return { valid: false, reason: "Selected implement not found." };

  return validateCompatibility(machine, implement, compatibility);
}
