import { describe, expect, it } from "vitest";

import { createInitialOperationsState } from "./fixtures/operations-data";
import { isValidWorkOrderTransition, isWorkOrderBillingReady } from "@/lib/domain/operations";
import {
  completeWorkOrder,
  recordFarmerConfirmation,
  recordFuel,
  recordMeterReading,
  resolveDispute,
  startWorkOrder,
} from "@/lib/services/operations-service";
import { mobileJobCompletionSchema } from "@/lib/validation/operations";

describe("Phase 03 — Field Operations", () => {
  it("enforces valid work order state machine transitions", () => {
    expect(isValidWorkOrderTransition("scheduled", "in_progress")).toBe(true);
    expect(isValidWorkOrderTransition("completed", "in_progress")).toBe(false);
    expect(isValidWorkOrderTransition("draft", "completed")).toBe(false);
  });

  it("blocks starting without start meter and blocks billing while disputed", () => {
    const state = createInitialOperationsState();
    const noMeter = startWorkOrder(state, "wo-1045");
    expect(noMeter.ok).toBe(false);

    const disputedWo = state.workOrders.find((w) => w.id === "wo-1044")!;
    expect(isWorkOrderBillingReady(disputedWo)).toBe(false);

    const cannotComplete = completeWorkOrder(state, "wo-1044");
    expect(cannotComplete.ok).toBe(false);

    const resolved = resolveDispute(state, "wo-1044", 5.6);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.data.state.workOrders.find((w) => w.id === "wo-1044")!.measurement?.isDisputed).toBe(false);
  });

  it("completes combine WO with meter end + farmer confirmation and suggests straw reaper follow-up", () => {
    let state = createInitialOperationsState();

    const endMeter = recordMeterReading(state, {
      workOrderId: "wo-1046",
      readingType: "end",
      engineHours: 1572,
    });
    expect(endMeter.ok).toBe(true);
    if (!endMeter.ok) return;
    state = endMeter.data.state;

    const conf = recordFarmerConfirmation(state, {
      workOrderId: "wo-1046",
      farmerName: "Indore Agro Manager",
      method: "otp",
      otpVerified: true,
    });
    expect(conf.ok).toBe(true);
    if (!conf.ok) return;
    state = conf.data.state;

    const fuel = recordFuel(state, { workOrderId: "wo-1046", liters: 25, ratePerLiterInr: 95 });
    expect(fuel.ok).toBe(true);
    if (!fuel.ok) return;
    state = fuel.data.state;

    const completed = completeWorkOrder(state, "wo-1046");
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.data.result.followUpCreated).toBe(true);
  });

  it("validates mobile completion payload schema", () => {
    const valid = mobileJobCompletionSchema.safeParse({
      idempotencyKey: "550e8400-e29b-41d4-a716-446655440000",
      completedAt: "2026-12-20T14:30:00+05:30",
      acresCompleted: 4.5,
      disputedAcres: false,
      idleMinutes: 20,
      meterReadingEnd: 1572.5,
      fuelLiters: 18,
      farmerConfirmation: { farmerName: "Ram Singh", method: "otp", otpVerified: true },
    });
    expect(valid.success).toBe(true);

    const badAcres = mobileJobCompletionSchema.safeParse({
      idempotencyKey: "abc1234",
      completedAt: "2026-12-20T14:30:00+05:30",
      acresCompleted: 0,
      meterReadingEnd: 100,
      farmerConfirmation: { farmerName: "Ram Singh", method: "otp" },
    });
    expect(badAcres.success).toBe(false);
  });
});
