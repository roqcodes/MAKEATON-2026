import { buildHindiBookingConfirmation } from "@/lib/domain/messages/hi";
import {
  checkCompatibility,
  compareQueueOrder,
  computeQuoteWithGroupPricing,
  rangesOverlap,
  SERVICE_RATE_CARD,
  suggestTravelBuffer,
  type BookingConfirmationEntry,
  type BookingRecord,
  type OrchestrationState,
} from "@/lib/domain/orchestration";
import type { ServiceResult } from "@/lib/services/interfaces";
import type {
  AllocateScheduleInput,
  CreateBookingInput,
  CreateOperatorInput,
  OperatorLeaveInput,
  RainRescheduleInput,
  ReorderQueueInput,
} from "@/lib/validation/orchestration";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export type OrchestrationTransition<T> = ServiceResult<{
  state: OrchestrationState;
  result: T;
}>;

/**
 * Creates a new booking from a service request in `quoted` status
 * with group pricing rate snapshot.
 */
export function createBooking(
  state: OrchestrationState,
  input: CreateBookingInput,
): OrchestrationTransition<BookingRecord> {
  const village = state.villages.find((v) => v.id === input.villageId);
  const service = SERVICE_RATE_CARD[input.serviceCode];
  const qty = input.estimatedQuantity ?? input.areaAcres;
  const quote = computeQuoteWithGroupPricing(service.baseRateInr, qty, input.groupDiscountBps);
  const buffer = suggestTravelBuffer(input.villageId, state.villages);
  const now = new Date().toISOString();
  const bookingNo = `BK-${1049 + state.bookings.length}`;

  const booking: BookingRecord = {
    id: makeId("bk"),
    bookingNo,
    customerId: input.customerId,
    customerName: input.customerName,
    farmerGroupLabel: input.farmerGroupLabel,
    groupDiscountBps: input.groupDiscountBps,
    villageId: input.villageId,
    villageName: village?.name ?? "Indore",
    fieldLabel: input.fieldLabel,
    areaAcres: input.areaAcres,
    serviceCode: input.serviceCode,
    serviceName: service.name,
    season: input.season,
    status: "quoted",
    pricingUnit: service.unit,
    baseRateInr: service.baseRateInr,
    agreedRateInr: quote.finalRateInr,
    estimatedQuantity: qty,
    travelBufferMinutes: buffer.bufferMinutes,
    notes: input.notes,
    createdAt: now,
  };

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: [booking, ...state.bookings],
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: booking.id,
            bookingNo: booking.bookingNo,
            fromStatus: "enquiry",
            toStatus: "quoted",
            reason: `Quote generated (${input.groupDiscountBps > 0 ? `group discount ${input.groupDiscountBps / 100}%` : "standard rate card"})`,
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: booking,
    },
  };
}

/**
 * Confirms a booking, snapshots confirmedAt, generates the Hindi confirmation message,
 * and logs it in `booking_confirmations`.
 */
export function confirmBooking(
  state: OrchestrationState,
  bookingId: string,
): OrchestrationTransition<BookingConfirmationEntry> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } };
  }
  if (!["enquiry", "quoted"].includes(booking.status)) {
    return {
      ok: false,
      error: {
        code: "INVALID_TRANSITION",
        message: `Cannot confirm booking from status "${booking.status}".`,
      },
    };
  }

  const now = new Date().toISOString();
  const hiService = SERVICE_RATE_CARD[booking.serviceCode]?.hiName ?? booking.serviceName;
  const messageText = buildHindiBookingConfirmation({
    farmerName: booking.customerName,
    serviceName: hiService,
    villageName: booking.villageName,
    acres: booking.areaAcres,
    preferredDate: booking.season,
    bookingNo: booking.bookingNo,
    yardPhone: "9826010000",
  });

  const confirmation: BookingConfirmationEntry = {
    id: makeId("conf"),
    bookingId: booking.id,
    bookingNo: booking.bookingNo,
    locale: "hi",
    channel: "whatsapp_manual",
    messageText,
    sentAt: now,
  };

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "confirmed", confirmedAt: now } : b,
        ),
        confirmations: [confirmation, ...state.confirmations],
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: booking.id,
            bookingNo: booking.bookingNo,
            fromStatus: booking.status,
            toStatus: "confirmed",
            reason: "Booking confirmed & Hindi message logged",
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: confirmation,
    },
  };
}

/**
 * Enqueues a confirmed booking FIFO among queued bookings for the same service + season.
 */
export function enqueueBooking(
  state: OrchestrationState,
  bookingId: string,
): OrchestrationTransition<{ queuePosition: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } };
  }
  if (booking.status !== "confirmed") {
    return {
      ok: false,
      error: {
        code: "INVALID_TRANSITION",
        message: "Only confirmed bookings can enter the fair queue.",
      },
    };
  }

  const sameLane = state.bookings
    .filter(
      (b) =>
        b.status === "queued" &&
        b.serviceCode === booking.serviceCode &&
        b.season === booking.season,
    )
    .sort(compareQueueOrder);

  const nextPos = sameLane.length + 1;
  const now = new Date().toISOString();

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "queued", queuePosition: nextPos } : b,
        ),
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: booking.id,
            bookingNo: booking.bookingNo,
            fromStatus: "confirmed",
            toStatus: "queued",
            reason: `FIFO enqueue for ${booking.serviceName} (${booking.season}) — position #${nextPos}`,
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: { queuePosition: nextPos },
    },
  };
}

/**
 * Reorders a queued booking WITH mandatory audit reason.
 * Renumbers the lane deterministically (1..N).
 */
export function reorderQueue(
  state: OrchestrationState,
  input: ReorderQueueInput,
): OrchestrationTransition<{ newPosition: number }> {
  const target = state.bookings.find((b) => b.id === input.bookingId);
  if (!target || target.status !== "queued") {
    return {
      ok: false,
      error: { code: "NOT_QUEUED", message: "Only queued bookings can be reordered." },
    };
  }
  if (!input.reason || input.reason.trim().length < 5) {
    return {
      ok: false,
      error: {
        code: "AUDIT_REASON_REQUIRED",
        message: "A mandatory audit reason (min 5 chars) is required to reorder the queue.",
      },
    };
  }

  const lane = state.bookings
    .filter(
      (b) =>
        b.status === "queued" &&
        b.serviceCode === target.serviceCode &&
        b.season === target.season &&
        b.id !== target.id,
    )
    .sort(compareQueueOrder);

  const clampedIndex = Math.max(0, Math.min(input.newPosition - 1, lane.length));
  lane.splice(clampedIndex, 0, target);

  const posMap = new Map<string, number>();
  lane.forEach((b, i) => posMap.set(b.id, i + 1));

  const now = new Date().toISOString();
  const finalPos = posMap.get(target.id)!;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          posMap.has(b.id) ? { ...b, queuePosition: posMap.get(b.id) } : b,
        ),
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: target.id,
            bookingNo: target.bookingNo,
            fromStatus: "queued",
            toStatus: "queued",
            reason: `Queue reorder #${target.queuePosition ?? "?"} → #${finalPos} — Audit: ${input.reason.trim()}`,
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: { newPosition: finalPos },
    },
  };
}

/**
 * Allocates machine (+ optional implement + optional operator) with:
 * - Compatibility check
 * - Travel buffer
 * - Conflict detection against existing reservations and operator unavailability
 */
export function allocateSchedule(
  state: OrchestrationState,
  input: AllocateScheduleInput,
): OrchestrationTransition<{ reservationId: string }> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } };
  }

  const startMs = new Date(input.startsAt).getTime();
  const endMs = new Date(input.endsAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return {
      ok: false,
      error: { code: "INVALID_WINDOW", message: "End time must be after start time." },
    };
  }

  const compat = checkCompatibility(
    input.machineId,
    input.implementId || undefined,
    state.machines,
    state.implements,
    state.compatibility,
  );
  if (!compat.valid) {
    return {
      ok: false,
      error: { code: "COMPATIBILITY_ERROR", message: compat.reason ?? "Incompatible pair." },
    };
  }

  const machine = state.machines.find((m) => m.id === input.machineId)!;

  // Check machine overlap (excluding current booking if re-allocating)
  const machineConflict = state.reservations.find(
    (r) =>
      r.bookingId !== booking.id &&
      r.machineId === input.machineId &&
      rangesOverlap(input.startsAt, input.endsAt, r.startsAt, r.endsAt, input.travelBufferMinutes),
  );
  if (machineConflict) {
    return {
      ok: false,
      error: {
        code: "SCHEDULE_CONFLICT",
        message: `${machine.name} conflicts with ${machineConflict.bookingNo} (including ${input.travelBufferMinutes} min travel buffer).`,
      },
    };
  }

  // Check implement overlap
  if (input.implementId) {
    const imp = state.implements.find((i) => i.id === input.implementId);
    const impConflict = state.reservations.find(
      (r) =>
        r.bookingId !== booking.id &&
        r.implementId === input.implementId &&
        rangesOverlap(input.startsAt, input.endsAt, r.startsAt, r.endsAt, input.travelBufferMinutes),
    );
    if (impConflict) {
      return {
        ok: false,
        error: {
          code: "SCHEDULE_CONFLICT",
          message: `${imp?.name ?? "Implement"} is already reserved on ${impConflict.bookingNo}.`,
        },
      };
    }
  }

  // Check operator overlap & unavailability
  if (input.operatorId) {
    const op = state.operators.find((o) => o.id === input.operatorId);
    const opLeave = state.operatorUnavailability.find(
      (u) =>
        u.operatorId === input.operatorId &&
        rangesOverlap(input.startsAt, input.endsAt, u.startsAt, u.endsAt, 0),
    );
    if (opLeave) {
      return {
        ok: false,
        error: {
          code: "OPERATOR_UNAVAILABLE",
          message: `${op?.displayName ?? "Operator"} is unavailable (${opLeave.reason}).`,
        },
      };
    }

    const opConflict = state.reservations.find(
      (r) =>
        r.bookingId !== booking.id &&
        r.operatorId === input.operatorId &&
        rangesOverlap(input.startsAt, input.endsAt, r.startsAt, r.endsAt, input.travelBufferMinutes),
    );
    if (opConflict) {
      return {
        ok: false,
        error: {
          code: "SCHEDULE_CONFLICT",
          message: `${op?.displayName ?? "Operator"} is already assigned to ${opConflict.bookingNo}.`,
        },
      };
    }
  }

  const now = new Date().toISOString();
  const reservationId = makeId("res");
  const nextReservations = [
    ...state.reservations.filter((r) => r.bookingId !== booking.id),
    {
      id: reservationId,
      bookingId: booking.id,
      bookingNo: booking.bookingNo,
      machineId: input.machineId,
      implementId: input.implementId || undefined,
      operatorId: input.operatorId || undefined,
      startsAt: new Date(input.startsAt).toISOString(),
      endsAt: new Date(input.endsAt).toISOString(),
      travelBufferMinutes: input.travelBufferMinutes,
    },
  ];

  return {
    ok: true,
    data: {
      state: {
        ...state,
        reservations: nextReservations,
        bookings: state.bookings.map((b) =>
          b.id === booking.id
            ? {
                ...b,
                status: "scheduled",
                queuePosition: undefined,
                scheduledStart: new Date(input.startsAt).toISOString(),
                scheduledEnd: new Date(input.endsAt).toISOString(),
                travelBufferMinutes: input.travelBufferMinutes,
              }
            : b,
        ),
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: booking.id,
            bookingNo: booking.bookingNo,
            fromStatus: booking.status,
            toStatus: "scheduled",
            reason: `Allocated ${machine.name} (+${input.travelBufferMinutes}m travel buffer)`,
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: { reservationId },
    },
  };
}

/**
 * Releases all reservations for a booking and returns it to confirmed status.
 */
export function releaseReservations(
  state: OrchestrationState,
  bookingId: string,
): OrchestrationTransition<{ released: boolean }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } };
  }
  const now = new Date().toISOString();

  return {
    ok: true,
    data: {
      state: {
        ...state,
        reservations: state.reservations.filter((r) => r.bookingId !== bookingId),
        bookings: state.bookings.map((b) =>
          b.id === bookingId
            ? { ...b, status: "confirmed", scheduledStart: undefined, scheduledEnd: undefined }
            : b,
        ),
        statusHistory: [
          {
            id: makeId("hist"),
            bookingId: booking.id,
            bookingNo: booking.bookingNo,
            fromStatus: booking.status,
            toStatus: "confirmed",
            reason: "Reservation released",
            actor: "Dispatcher",
            createdAt: now,
          },
          ...state.statusHistory,
        ],
      },
      result: { released: true },
    },
  };
}

/**
 * Transactional rain reschedule:
 * Moves all selected bookings + reservations forward by `shiftDays`,
 * preserving booking IDs, leaving zero orphan reservations, and logging `rain_delay`.
 */
export function rescheduleForRain(
  state: OrchestrationState,
  input: RainRescheduleInput,
): OrchestrationTransition<{ movedCount: number }> {
  const targetSet = new Set(input.bookingIds);
  const shiftMs = input.shiftDays * 24 * 60 * 60 * 1000;
  const now = new Date().toISOString();
  let movedCount = 0;

  const newBookings = state.bookings.map((b) => {
    if (!targetSet.has(b.id) || !b.scheduledStart || !b.scheduledEnd) return b;
    movedCount += 1;
    return {
      ...b,
      status: "scheduled" as const,
      scheduledStart: new Date(new Date(b.scheduledStart).getTime() + shiftMs).toISOString(),
      scheduledEnd: new Date(new Date(b.scheduledEnd).getTime() + shiftMs).toISOString(),
      weatherNote: `rain_delay (+${input.shiftDays}d): ${input.weatherNote}`,
    };
  });

  if (movedCount === 0) {
    return {
      ok: false,
      error: {
        code: "NOTHING_TO_SHIFT",
        message: "No scheduled bookings selected to reschedule.",
      },
    };
  }

  const newReservations = state.reservations.map((r) => {
    if (!targetSet.has(r.bookingId)) return r;
    return {
      ...r,
      startsAt: new Date(new Date(r.startsAt).getTime() + shiftMs).toISOString(),
      endsAt: new Date(new Date(r.endsAt).getTime() + shiftMs).toISOString(),
    };
  });

  const historyAdds = newBookings
    .filter((b) => targetSet.has(b.id) && b.scheduledStart)
    .map((b) => ({
      id: makeId("hist"),
      bookingId: b.id,
      bookingNo: b.bookingNo,
      fromStatus: "scheduled" as const,
      toStatus: "scheduled" as const,
      reason: `rain_delay — shifted +${input.shiftDays} day(s): ${input.weatherNote}`,
      actor: "Dispatcher",
      createdAt: now,
    }));

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: newBookings,
        reservations: newReservations,
        statusHistory: [...historyAdds, ...state.statusHistory],
      },
      result: { movedCount },
    },
  };
}

export function createWorkOrderDraft(
  state: OrchestrationState,
  bookingId: string,
): OrchestrationTransition<{ workOrderDraftNo: string }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking || booking.status !== "scheduled") {
    return {
      ok: false,
      error: { code: "NOT_SCHEDULED", message: "Only scheduled bookings can generate a WO draft." },
    };
  }
  if (booking.workOrderDraftNo) {
    return {
      ok: true,
      data: { state, result: { workOrderDraftNo: booking.workOrderDraftNo } },
    };
  }
  const woNo = `WO-${booking.bookingNo.replace("BK-", "")}`;
  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, workOrderDraftNo: woNo } : b,
        ),
      },
      result: { workOrderDraftNo: woNo },
    },
  };
}

export function addOperator(
  state: OrchestrationState,
  input: CreateOperatorInput,
): OrchestrationTransition<{ operatorId: string }> {
  const id = makeId("op");
  return {
    ok: true,
    data: {
      state: {
        ...state,
        operators: [
          {
            id,
            displayName: input.displayName,
            phone: input.phone,
            homeVillageId: input.homeVillageId,
            hourlyRateInr: input.hourlyRateInr,
            skills: input.skills,
            isActive: true,
          },
          ...state.operators,
        ],
      },
      result: { operatorId: id },
    },
  };
}

export function addOperatorLeave(
  state: OrchestrationState,
  input: OperatorLeaveInput,
): OrchestrationTransition<{ leaveId: string }> {
  const id = makeId("unav");
  return {
    ok: true,
    data: {
      state: {
        ...state,
        operatorUnavailability: [
          {
            id,
            operatorId: input.operatorId,
            startsAt: new Date(input.startsAt).toISOString(),
            endsAt: new Date(input.endsAt).toISOString(),
            reason: input.reason,
          },
          ...state.operatorUnavailability,
        ],
      },
      result: { leaveId: id },
    },
  };
}
