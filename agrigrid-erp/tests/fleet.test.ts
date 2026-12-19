import { describe, expect, it } from "vitest";

import { createInitialFleetState } from "./fixtures/fleet-data";
import {
  calculateDamageDeduction,
  calculateMaintenanceDue,
  isRentalOverdue,
  validateCompatibility,
} from "@/lib/domain/fleet";
import {
  adjustPartsStock,
  checkoutTool,
  completeMaintenance,
  reportBreakdown,
  resolveBreakdown,
  returnTool,
  runOverdueCheck,
  toggleCompatibility,
} from "@/lib/services/fleet-service";

describe("Phase 04 — Fleet & Assets", () => {
  it("matches Dharti fleet seed counts (8 tractors, 5 seed drills, 2 combines, 2 straw reapers)", () => {
    const state = createInitialFleetState();
    expect(state.machines.filter((m) => m.category === "tractor")).toHaveLength(8);
    expect(state.implements.filter((i) => i.category === "seed_drill")).toHaveLength(5);
    expect(state.machines.filter((m) => m.category === "combine")).toHaveLength(2);
    expect(state.machines.filter((m) => m.category === "straw_reaper")).toHaveLength(2);
  });

  it("validates tractor + implement compatibility and blocks combine mismatch", () => {
    const state = createInitialFleetState();
    const tractor = state.machines.find((m) => m.id === "m-t01")!;
    const combine = state.machines.find((m) => m.id === "m-c01")!;
    const seedDrill = state.implements.find((i) => i.id === "imp-sd01")!;

    expect(validateCompatibility(tractor, seedDrill, state.compatibility).valid).toBe(true);

    const mismatch = validateCompatibility(combine, seedDrill, state.compatibility);
    expect(mismatch.valid).toBe(false);
    expect(mismatch.reason).toContain("cannot tow");

    const toggleBlocked = toggleCompatibility(state, combine.id, seedDrill.id);
    expect(toggleBlocked.ok).toBe(false);
  });

  it("reduces tool available qty on checkout and restores on return", () => {
    const state = createInitialFleetState();
    const beforeQty = state.tools.find((t) => t.id === "tl-01")!.qtyAvailable;

    const checkout = checkoutTool(state, {
      customerId: "cust-1",
      toolId: "tl-01",
      dueBackAt: "2026-12-25",
      depositInr: 1000,
      conditionGrade: "good",
      notes: "Dispatched clean",
    });

    expect(checkout.ok).toBe(true);
    if (!checkout.ok) return;

    const afterQty = checkout.data.state.tools.find((t) => t.id === "tl-01")!.qtyAvailable;
    expect(afterQty).toBe(beforeQty - 1);

    const returned = returnTool(checkout.data.state, {
      toolRentalId: checkout.data.result.rentalId,
      conditionGrade: "damaged",
      damageCodes: ["CASING_CRACK"],
      manualDeductionInr: 0,
      notes: "Tank cracked during transport",
    });

    expect(returned.ok).toBe(true);
    if (!returned.ok) return;

    expect(returned.data.result.depositInsufficient).toBe(true);
    expect(returned.data.result.customerBalanceDueInr).toBe(200);
    expect(returned.data.state.tools.find((t) => t.id === "tl-01")!.qtyAvailable).toBe(beforeQty);
  });

  it("detects overdue rentals and marks them via overdue sweep", () => {
    const state = createInitialFleetState();
    expect(isRentalOverdue("2026-12-10T00:00:00Z", "checked_out", new Date("2026-12-19T00:00:00Z"))).toBe(true);
    expect(isRentalOverdue("2026-12-10T00:00:00Z", "returned", new Date("2026-12-19T00:00:00Z"))).toBe(false);

    const sweep = runOverdueCheck(state, new Date("2026-12-25T00:00:00Z"));
    expect(sweep.ok).toBe(true);
    if (!sweep.ok) return;
    expect(sweep.data.result.markedCount).toBe(2);
  });

  it("calculates engine-hour maintenance due and resets counter on completion", () => {
    const state = createInitialFleetState();
    const combine = state.machines.find((m) => m.id === "m-c02")!;
    const due = calculateMaintenanceDue(combine.engineHours, 1560, 80);
    expect(due.isDue).toBe(true);
    expect(due.overdueBy).toBe(2);

    const beforePart = state.spareParts.find((p) => p.id === "sp-03")!.quantityOnHand;
    const completed = completeMaintenance(state, {
      scheduleId: "ms-01",
      costInr: 4500,
      sparePartId: "sp-03",
      sparePartQty: 1,
      notes: "Replaced V-belt",
    });

    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.data.state.spareParts.find((p) => p.id === "sp-03")!.quantityOnHand).toBe(
      beforePart - 1,
    );
    expect(completed.data.state.machines.find((m) => m.id === "m-c02")!.status).toBe("available");
  });

  it("reports breakdown, locks machine down, notifies mechanic, and clears on resolve", () => {
    const state = createInitialFleetState();
    const notifCountBefore = state.notifications.filter((n) => n.targetRole === "mechanic").length;

    const reported = reportBreakdown(state, {
      machineId: "m-t01",
      severity: "critical",
      description: "Gearbox locked in Bilawali field",
      workOrderRef: "WO-1055",
    });

    expect(reported.ok).toBe(true);
    if (!reported.ok) return;

    expect(reported.data.state.machines.find((m) => m.id === "m-t01")!.status).toBe("breakdown");
    expect(
      reported.data.state.notifications.filter((n) => n.targetRole === "mechanic").length,
    ).toBe(notifCountBefore + 1);

    const resolved = resolveBreakdown(reported.data.state, reported.data.result.incidentId);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.data.state.machines.find((m) => m.id === "m-t01")!.status).toBe("available");
  });

  it("classifies maintenance as due, nearly due (80%-99%), or ok", () => {
    const ok = calculateMaintenanceDue(179, 0, 250);
    expect(ok.isDue).toBe(false);
    expect(ok.isDueSoon).toBe(false);
    expect(ok.status).toBe("ok");

    const soon = calculateMaintenanceDue(200, 0, 250);
    expect(soon.progressPct).toBe(80);
    expect(soon.isDue).toBe(false);
    expect(soon.isDueSoon).toBe(true);
    expect(soon.status).toBe("due_soon");

    const due = calculateMaintenanceDue(250, 0, 250);
    expect(due.isDue).toBe(true);
    expect(due.isDueSoon).toBe(false);
    expect(due.status).toBe("due");
  });

  it("prevents negative spare parts stock adjustments", () => {
    const state = createInitialFleetState();
    const bad = adjustPartsStock(state, {
      sparePartId: "sp-03",
      quantityDelta: -99,
      reason: "Invalid deduction",
    });
    expect(bad.ok).toBe(false);
    expect(calculateDamageDeduction(1000, ["HOSE_LEAK", "NOZZLE_BROKEN"]).deductionInr).toBe(550);
  });
});
