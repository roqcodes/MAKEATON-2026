import { describe, expect, it } from "vitest";

import { createInitialOrchestrationState } from "./fixtures/orchestration-data";
import {
  compareQueueOrder,
  computeQuoteWithGroupPricing,
  suggestTravelBuffer,
} from "@/lib/domain/orchestration";
import {
  allocateSchedule,
  confirmBooking,
  enqueueBooking,
  reorderQueue,
  rescheduleForRain,
} from "@/lib/services/orchestration-service";

describe("Phase 02 — Resource Orchestration", () => {
  it("seeds three seed-drill bookings in FIFO queue order (positions 1, 2, 3)", () => {
    const state = createInitialOrchestrationState();
    const queued = state.bookings
      .filter((b) => b.status === "queued" && b.serviceCode === "SEED_DRILL")
      .sort(compareQueueOrder);

    expect(queued).toHaveLength(3);
    expect(queued.map((b) => b.queuePosition)).toEqual([1, 2, 3]);
  });

  it("computes group pricing discount snapshot and travel buffer", () => {
    const state = createInitialOrchestrationState();
    const quote = computeQuoteWithGroupPricing(900, 10, 500);
    expect(quote.finalRateInr).toBe(855);
    expect(quote.totalInr).toBe(8550);

    const sameVillage = suggestTravelBuffer("v1", state.villages);
    expect(sameVillage.bufferMinutes).toBe(35);

    const crossVillage = suggestTravelBuffer("v2", state.villages, "v1");
    expect(crossVillage.bufferMinutes).toBeGreaterThan(35);
  });

  it("confirms booking with Hindi confirmation log and enqueues FIFO", () => {
    const state = createInitialOrchestrationState();
    const confirmed = confirmBooking(state, "bk-1048");
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;

    expect(confirmed.data.result.locale).toBe("hi");
    expect(confirmed.data.result.messageText).toContain("BK-1048");

    const enqueued = enqueueBooking(confirmed.data.state, "bk-1048");
    expect(enqueued.ok).toBe(true);
    if (!enqueued.ok) return;
    expect(enqueued.data.result.queuePosition).toBe(1);
  });

  it("requires audit reason to reorder queue", () => {
    const state = createInitialOrchestrationState();
    const bad = reorderQueue(state, {
      bookingId: "bk-1043",
      newPosition: 1,
      reason: "no",
    });
    expect(bad.ok).toBe(false);

    const good = reorderQueue(state, {
      bookingId: "bk-1043",
      newPosition: 1,
      reason: "Approved batch consolidation near Rajoda",
    });
    expect(good.ok).toBe(true);
    if (!good.ok) return;
    expect(good.data.result.newPosition).toBe(1);
    expect(good.data.state.statusHistory[0].reason).toContain("Audit:");
  });

  it("rejects double-booking same tractor and incompatible combine + seed drill", () => {
    const state = createInitialOrchestrationState();

    // Overlap with existing m-t01 reservation BK-1044 (2026-12-20 07:00-11:00)
    const conflict = allocateSchedule(state, {
      bookingId: "bk-1041",
      machineId: "m-t01",
      implementId: "imp-sd01",
      operatorId: "op-3",
      startsAt: "2026-12-20T09:00:00.000Z",
      endsAt: "2026-12-20T12:00:00.000Z",
      travelBufferMinutes: 35,
    });
    expect(conflict.ok).toBe(false);
    if (!conflict.ok) expect(conflict.error.code).toBe("SCHEDULE_CONFLICT");

    // Combine + seed drill mismatch blocked
    const mismatch = allocateSchedule(state, {
      bookingId: "bk-1041",
      machineId: "m-c01",
      implementId: "imp-sd01",
      operatorId: "op-3",
      startsAt: "2026-12-24T07:00:00.000Z",
      endsAt: "2026-12-24T10:00:00.000Z",
      travelBufferMinutes: 35,
    });
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) expect(mismatch.error.code).toBe("COMPATIBILITY_ERROR");

    // Valid slot succeeds
    const valid = allocateSchedule(state, {
      bookingId: "bk-1041",
      machineId: "m-t02",
      implementId: "imp-sd03",
      operatorId: "op-3",
      startsAt: "2026-12-23T07:00:00.000Z",
      endsAt: "2026-12-23T11:00:00.000Z",
      travelBufferMinutes: 35,
    });
    expect(valid.ok).toBe(true);
  });

  it("blocks allocating an operator during their unavailability leave slot", () => {
    const state = createInitialOrchestrationState();
    const res = allocateSchedule(state, {
      bookingId: "bk-1041",
      machineId: "m-t02",
      implementId: "imp-sd03",
      operatorId: "op-4",
      startsAt: "2026-12-21T08:00:00.000Z",
      endsAt: "2026-12-21T12:00:00.000Z",
      travelBufferMinutes: 35,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("OPERATOR_UNAVAILABLE");
  });

  it("rain reschedules >=2 bookings atomically without orphan reservations", () => {
    const state = createInitialOrchestrationState();
    const moved = rescheduleForRain(state, {
      bookingIds: ["bk-1044", "bk-1045"],
      shiftDays: 2,
      weatherNote: "Heavy Kharif shower forecast",
    });

    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    expect(moved.data.result.movedCount).toBe(2);

    const b1044 = moved.data.state.bookings.find((b) => b.id === "bk-1044")!;
    const r1044 = moved.data.state.reservations.find((r) => r.bookingId === "bk-1044")!;
    expect(b1044.scheduledStart).toBe("2026-12-22T07:00:00.000Z");
    expect(r1044.startsAt).toBe("2026-12-22T07:00:00.000Z");
    expect(b1044.weatherNote).toContain("rain_delay");
  });
});
