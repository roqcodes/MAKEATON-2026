import {
  isValidWorkOrderTransition,
  type OperationsState,
  type WorkOrderEvent,
} from "@/lib/domain/operations";
import type { ServiceResult } from "@/lib/services/interfaces";
import type {
  FarmerConfirmationInput,
  FuelEntryInput,
  JobMeasurementInput,
  MeterReadingInput,
} from "@/lib/validation/operations";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function appendEvent(
  events: WorkOrderEvent[],
  eventType: WorkOrderEvent["eventType"],
  summary: string,
  actor = "Dispatcher",
): WorkOrderEvent[] {
  return [
    { id: makeId("evt"), eventType, summary, actor, recordedAt: new Date().toISOString() },
    ...events,
  ];
}

export type OpsTransition<T> = ServiceResult<{ state: OperationsState; result: T }>;

/**
 * Records start or end hour-meter reading on a work order.
 */
export function recordMeterReading(
  state: OperationsState,
  input: MeterReadingInput,
): OpsTransition<{ readingId: string }> {
  const wo = state.workOrders.find((w) => w.id === input.workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };

  if (input.readingType === "end" && wo.meterStart !== undefined && input.engineHours < wo.meterStart) {
    return {
      ok: false,
      error: {
        code: "INVALID_METER",
        message: `End reading (${input.engineHours}) cannot be less than start (${wo.meterStart}).`,
      },
    };
  }

  const readingId = makeId("mr");
  const now = new Date().toISOString();

  return {
    ok: true,
    data: {
      state: {
        ...state,
        meterReadings: [
          {
            id: readingId,
            workOrderId: wo.id,
            machineId: wo.machineId,
            readingType: input.readingType,
            engineHours: input.engineHours,
            capturedAt: now,
          },
          ...state.meterReadings,
        ],
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                meterStart: input.readingType === "start" ? input.engineHours : w.meterStart,
                meterEnd: input.readingType === "end" ? input.engineHours : w.meterEnd,
                events: appendEvent(
                  w.events,
                  "meter_reading",
                  `${input.readingType === "start" ? "Start" : "End"} meter recorded: ${input.engineHours} hrs`,
                  w.operatorName,
                ),
              }
            : w,
        ),
      },
      result: { readingId },
    },
  };
}

/**
 * Starts a scheduled work order. Requires meterStart to be captured first.
 */
export function startWorkOrder(
  state: OperationsState,
  workOrderId: string,
  meterStart?: number,
): OpsTransition<{ status: string }> {
  const wo = state.workOrders.find((w) => w.id === workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };
  if (!isValidWorkOrderTransition(wo.status, "in_progress")) {
    return {
      ok: false,
      error: { code: "INVALID_TRANSITION", message: `Cannot start from "${wo.status}".` },
    };
  }
  const effectiveStart = meterStart ?? wo.meterStart;
  if (effectiveStart === undefined) {
    return {
      ok: false,
      error: { code: "METER_REQUIRED", message: "Start meter reading is required to begin job." },
    };
  }

  return {
    ok: true,
    data: {
      state: {
        ...state,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: "in_progress",
                meterStart: effectiveStart,
                pauseReason: undefined,
                events: appendEvent(
                  w.events,
                  "started",
                  `Work order started (meter ${effectiveStart} hrs)`,
                  w.operatorName,
                ),
              }
            : w,
        ),
      },
      result: { status: "in_progress" },
    },
  };
}

export function pauseWorkOrder(
  state: OperationsState,
  workOrderId: string,
  reason: "rain" | "breakdown" | "operator_wait",
): OpsTransition<{ status: string }> {
  const wo = state.workOrders.find((w) => w.id === workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };
  if (!isValidWorkOrderTransition(wo.status, "paused")) {
    return {
      ok: false,
      error: { code: "INVALID_TRANSITION", message: `Cannot pause from "${wo.status}".` },
    };
  }

  return {
    ok: true,
    data: {
      state: {
        ...state,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: "paused",
                pauseReason: reason,
                events: appendEvent(w.events, "paused", `Paused (${reason})`, w.operatorName),
              }
            : w,
        ),
      },
      result: { status: "paused" },
    },
  };
}

export function recordJobMeasurement(
  state: OperationsState,
  input: JobMeasurementInput,
): OpsTransition<{ disputed: boolean }> {
  const wo = state.workOrders.find((w) => w.id === input.workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };

  const nextStatus = input.isDisputed ? "disputed" : wo.status === "disputed" ? "in_progress" : wo.status;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: nextStatus,
                measurement: {
                  areaAcres: input.areaAcres,
                  farmerClaimedAcres: input.farmerClaimedAcres,
                  idleMinutes: input.idleMinutes,
                  isDisputed: input.isDisputed,
                  notes: input.notes,
                },
                events: appendEvent(
                  w.events,
                  input.isDisputed ? "dispute_flagged" : "measurement",
                  input.isDisputed
                    ? `Dispute flagged: ${input.areaAcres} ac vs claimed ${input.farmerClaimedAcres ?? "?"} ac (idle ${input.idleMinutes}m)`
                    : `Measured ${input.areaAcres} ac (idle ${input.idleMinutes}m)`,
                ),
              }
            : w,
        ),
      },
      result: { disputed: input.isDisputed },
    },
  };
}

export function resolveDispute(
  state: OperationsState,
  workOrderId: string,
  agreedAcres: number,
): OpsTransition<{ agreedAcres: number }> {
  const wo = state.workOrders.find((w) => w.id === workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };
  if (agreedAcres <= 0) {
    return { ok: false, error: { code: "INVALID_ACRES", message: "Agreed acres must be > 0." } };
  }

  return {
    ok: true,
    data: {
      state: {
        ...state,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: "in_progress",
                measurement: {
                  areaAcres: agreedAcres,
                  idleMinutes: w.measurement?.idleMinutes ?? 0,
                  isDisputed: false,
                  notes: `Dispute resolved at ${agreedAcres} acres.`,
                },
                events: appendEvent(
                  w.events,
                  "dispute_resolved",
                  `Acreage dispute resolved at ${agreedAcres} ac — cleared for completion`,
                ),
              }
            : w,
        ),
      },
      result: { agreedAcres },
    },
  };
}

export function recordFuel(
  state: OperationsState,
  input: FuelEntryInput,
): OpsTransition<{ costInr: number }> {
  const wo = state.workOrders.find((w) => w.id === input.workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };

  const costInr = Math.round(input.liters * input.ratePerLiterInr);

  return {
    ok: true,
    data: {
      state: {
        ...state,
        fuelEntries: [
          {
            id: makeId("fl"),
            workOrderId: wo.id,
            machineId: wo.machineId,
            machineName: wo.machineName,
            liters: input.liters,
            ratePerLiterInr: input.ratePerLiterInr,
            costInr,
            filledAt: new Date().toISOString(),
          },
          ...state.fuelEntries,
        ],
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                events: appendEvent(
                  w.events,
                  "fuel_logged",
                  `Diesel logged: ${input.liters} L (₹${costInr}) on ${w.machineName}`,
                  w.operatorName,
                ),
              }
            : w,
        ),
      },
      result: { costInr },
    },
  };
}

export function recordFarmerConfirmation(
  state: OperationsState,
  input: FarmerConfirmationInput,
): OpsTransition<{ confirmed: boolean }> {
  const wo = state.workOrders.find((w) => w.id === input.workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };

  const now = new Date().toISOString();
  return {
    ok: true,
    data: {
      state: {
        ...state,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                farmerConfirmation: {
                  farmerName: input.farmerName,
                  method: input.method,
                  otpVerified: input.otpVerified,
                  confirmedAt: now,
                },
                events: appendEvent(
                  w.events,
                  "farmer_confirmed",
                  `Confirmed by ${input.farmerName} (${input.method.toUpperCase()})`,
                  input.farmerName,
                ),
              }
            : w,
        ),
      },
      result: { confirmed: true },
    },
  };
}

/**
 * Completes a work order.
 * Enforces:
 * - Valid state transition
 * - Meter reading end present
 * - Measured acres > 0 and no open dispute
 * - Farmer confirmation recorded
 * Automatically suggests a straw reaper follow-up for completed combine jobs!
 */
export function completeWorkOrder(
  state: OperationsState,
  workOrderId: string,
): OpsTransition<{ followUpCreated: boolean }> {
  const wo = state.workOrders.find((w) => w.id === workOrderId);
  if (!wo) return { ok: false, error: { code: "NOT_FOUND", message: "Work order not found." } };
  if (!isValidWorkOrderTransition(wo.status, "completed")) {
    return {
      ok: false,
      error: { code: "INVALID_TRANSITION", message: `Cannot complete from "${wo.status}".` },
    };
  }
  if (wo.meterEnd === undefined) {
    return { ok: false, error: { code: "METER_END_REQUIRED", message: "End meter reading is required." } };
  }
  if (!wo.measurement || wo.measurement.areaAcres <= 0) {
    return { ok: false, error: { code: "ACRES_REQUIRED", message: "Record acres completed (> 0) first." } };
  }
  if (wo.measurement.isDisputed) {
    return { ok: false, error: { code: "DISPUTE_OPEN", message: "Resolve disputed acreage before completing." } };
  }
  if (!wo.farmerConfirmation) {
    return {
      ok: false,
      error: { code: "CONFIRMATION_REQUIRED", message: "Farmer confirmation is required before completion." },
    };
  }

  const alreadyHasFollowUp = state.followUps.some((f) => f.sourceWorkOrderId === wo.id);
  const shouldCreateFollowUp = wo.serviceCode === "COMBINE" && !alreadyHasFollowUp;
  const followUps = shouldCreateFollowUp
    ? [
        {
          id: makeId("fu"),
          sourceWorkOrderId: wo.id,
          sourceWorkOrderNo: wo.workOrderNo,
          customerName: wo.customerName,
          villageName: wo.villageName,
          fieldLabel: wo.fieldLabel,
          areaAcres: wo.measurement.areaAcres,
          status: "suggested" as const,
          createdAt: new Date().toISOString(),
        },
        ...state.followUps,
      ]
    : state.followUps;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        followUps,
        workOrders: state.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: "completed",
                events: appendEvent(
                  shouldCreateFollowUp
                    ? appendEvent(
                        w.events,
                        "followup_suggested",
                        "Straw reaper follow-up suggested after combine harvest",
                      )
                    : w.events,
                  "completed",
                  "Work order completed — ready for Phase 05 billing",
                ),
              }
            : w,
        ),
      },
      result: { followUpCreated: shouldCreateFollowUp },
    },
  };
}

export function markFollowUpBooked(
  state: OperationsState,
  followUpId: string,
): OpsTransition<{ booked: boolean }> {
  return {
    ok: true,
    data: {
      state: {
        ...state,
        followUps: state.followUps.map((f) =>
          f.id === followUpId ? { ...f, status: "booked" } : f,
        ),
      },
      result: { booked: true },
    },
  };
}
