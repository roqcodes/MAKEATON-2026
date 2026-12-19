import { describe, expect, it } from "vitest";

import { createInitialFinanceState } from "./fixtures/finance-data";
import { createInitialOrchestrationState } from "./fixtures/orchestration-data";
import {
  getControlTowerMetrics,
  getMachinePnl,
  getQueueDepth,
  getVillageReceivables,
  getWeeklyTrends,
} from "@/lib/services/analytics-service";

describe("Phase 06 — Control Tower & Analytics", () => {
  it("computes village receivables matching finance seed balances", () => {
    const finance = createInitialFinanceState();
    const rows = getVillageReceivables(finance);

    expect(rows.length).toBeGreaterThanOrEqual(2);
    const bilawali = rows.find((r) => r.villageName === "Bilawali")!;
    expect(bilawali.totalOutstandingPaise).toBeGreaterThan(0);
    expect(bilawali.harvestDeferredPaise).toBeGreaterThan(0);
  });

  it("computes machine profitability showing both fuel + revenue and negative EMI margin", () => {
    const finance = createInitialFinanceState();
    const orchestration = createInitialOrchestrationState();
    const pnl = getMachinePnl(finance, orchestration);

    const tractor1 = pnl.find((p) => p.machineName === "Tractor T-01")!;
    expect(tractor1.revenuePaise).toBeGreaterThan(0);
    expect(tractor1.fuelCostPaise).toBeGreaterThan(0);

    const tractor7 = pnl.find((p) => p.machineName === "Tractor T-07")!;
    expect(tractor7.emiSlicePaise).toBeGreaterThan(0);
    expect(tractor7.netMarginPaise).toBeLessThan(0);
  });

  it("matches queue depth directly to queued seed-drill bookings", () => {
    const orchestration = createInitialOrchestrationState();
    const finance = createInitialFinanceState();
    const depth = getQueueDepth(orchestration, "Kharif 2026");

    expect(depth.find((d) => d.serviceCode === "SEED_DRILL")?.queuedCount).toBe(3);

    const metrics = getControlTowerMetrics(orchestration, finance, "Kharif 2026");
    expect(metrics.totalQueued).toBe(3);
    expect(metrics.openBreakdowns).toBe(1);
    expect(metrics.weeklyTrends.length).toBe(8);
  });

  it("fills weekly trends with issued revenue and fuel from seed data", () => {
    const finance = createInitialFinanceState();
    const orchestration = createInitialOrchestrationState();
    const trends = getWeeklyTrends(orchestration, finance, "Kharif 2026");

    const totalRevenue = trends.reduce((sum, t) => sum + t.revenuePaise, 0);
    const totalFuel = trends.reduce((sum, t) => sum + t.fuelSpendPaise, 0);
    expect(totalRevenue).toBeGreaterThan(0);
    expect(totalFuel).toBeGreaterThan(0);
    expect(trends.some((t) => t.bookings > 0)).toBe(true);
  });
});
