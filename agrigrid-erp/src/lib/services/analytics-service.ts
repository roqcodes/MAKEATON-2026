import {
  invoiceOutstandingPaise,
  type FinanceState,
  type Paise,
} from "@/lib/domain/finance";
import { calculateMaintenanceDue } from "@/lib/domain/fleet";
import type { OrchestrationState } from "@/lib/domain/orchestration";

export type VillageReceivableRow = {
  villageName: string;
  currentPaise: Paise;
  overdue30Paise: Paise;
  overdue60PlusPaise: Paise;
  harvestDeferredPaise: Paise;
  totalOutstandingPaise: Paise;
};

export type MachinePnlRow = {
  machineName: string;
  category: string;
  revenuePaise: Paise;
  fuelCostPaise: Paise;
  maintenanceCostPaise: Paise;
  emiSlicePaise: Paise;
  netMarginPaise: Paise;
};

export type QueueDepthRow = {
  serviceCode: string;
  serviceName: string;
  queuedCount: number;
};

export type FleetUtilizationRow = {
  category: string;
  totalUnits: number;
  activeUnits: number;
  utilizationPct: number;
};

export function getVillageReceivables(
  finance: FinanceState,
  nowIso = "2026-12-19",
): VillageReceivableRow[] {
  const nowMs = new Date(nowIso).getTime();
  const map = new Map<string, VillageReceivableRow>();

  const ensure = (villageName: string): VillageReceivableRow => {
    let row = map.get(villageName);
    if (!row) {
      row = {
        villageName,
        currentPaise: 0,
        overdue30Paise: 0,
        overdue60PlusPaise: 0,
        harvestDeferredPaise: 0,
        totalOutstandingPaise: 0,
      };
      map.set(villageName, row);
    }
    return row;
  };

  for (const inv of finance.invoices) {
    if (inv.status !== "issued" && inv.status !== "partially_paid") continue;
    const due = invoiceOutstandingPaise(inv);
    if (due <= 0) continue;

    const row = ensure(inv.villageName);
    const daysPastDue = Math.floor((nowMs - new Date(inv.dueDate).getTime()) / 86_400_000);
    if (daysPastDue <= 0) {
      row.currentPaise += due;
    } else if (daysPastDue <= 30) {
      row.overdue30Paise += due;
    } else {
      row.overdue60PlusPaise += due;
    }
    row.totalOutstandingPaise += due;
  }

  for (const def of finance.deferredPromises) {
    if (def.status !== "open") continue;
    const inv = finance.invoices.find((i) => i.id === def.invoiceId);
    if (!inv) continue;
    const row = ensure(inv.villageName);
    row.harvestDeferredPaise += def.promisedAmountPaise;
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalOutstandingPaise - a.totalOutstandingPaise,
  );
}

/**
 * Computes machine P&L directly from Phase 05 invoices, expenses, and loans.
 * Formula: netMargin = revenue - fuelCost - maintenanceCost - emiSlice
 */
export function getMachinePnl(
  finance: FinanceState,
  orchestration: OrchestrationState,
): MachinePnlRow[] {
  const rows = orchestration.machines.map((m) => {
    const revenuePaise = finance.invoices
      .filter((inv) => ["issued", "partially_paid", "paid"].includes(inv.status))
      .flatMap((inv) => inv.lines)
      .filter((line) => line.machineName === m.name)
      .reduce((sum, line) => sum + line.lineTotalPaise, 0);

    const fuelCostPaise = finance.expenses
      .filter((e) => e.machineName === m.name && e.category === "fuel")
      .reduce((sum, e) => sum + e.amountPaise, 0);

    const maintenanceCostPaise = finance.expenses
      .filter((e) => e.machineName === m.name && e.category !== "fuel")
      .reduce((sum, e) => sum + e.amountPaise, 0);

    const emiSlicePaise = finance.loans
      .filter((l) => l.machineName === m.name)
      .reduce((sum, l) => sum + l.emiPaise, 0);

    return {
      machineName: m.name,
      category: m.category.replace("_", " "),
      revenuePaise,
      fuelCostPaise,
      maintenanceCostPaise,
      emiSlicePaise,
      netMarginPaise: revenuePaise - fuelCostPaise - maintenanceCostPaise - emiSlicePaise,
    };
  });

  // Prioritize machines with financial activity first
  return rows.sort(
    (a, b) =>
      Math.abs(b.revenuePaise) + Math.abs(b.emiSlicePaise) + Math.abs(b.fuelCostPaise) -
      (Math.abs(a.revenuePaise) + Math.abs(a.emiSlicePaise) + Math.abs(a.fuelCostPaise)),
  );
}

export function getQueueDepth(
  orchestration: OrchestrationState,
  season: string,
): QueueDepthRow[] {
  const map = new Map<string, QueueDepthRow>();
  for (const b of orchestration.bookings) {
    if (b.status !== "queued") continue;
    if (season !== "all" && b.season !== season) continue;
    const existing = map.get(b.serviceCode);
    if (existing) {
      existing.queuedCount += 1;
    } else {
      map.set(b.serviceCode, {
        serviceCode: b.serviceCode,
        serviceName: b.serviceName,
        queuedCount: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.queuedCount - a.queuedCount);
}

export function getFleetUtilization(
  orchestration: OrchestrationState,
): FleetUtilizationRow[] {
  const groups = new Map<string, { total: number; active: number }>();
  for (const m of orchestration.machines) {
    const key = m.category.replace("_", " ");
    const cur = groups.get(key) ?? { total: 0, active: 0 };
    cur.total += 1;
    if (m.status === "allocated" || m.status === "in_service") cur.active += 1;
    groups.set(key, cur);
  }
  return Array.from(groups.entries()).map(([category, v]) => ({
    category,
    totalUnits: v.total,
    activeUnits: v.active,
    utilizationPct: v.total === 0 ? 0 : Math.round((v.active / v.total) * 100),
  }));
}

export function getControlTowerMetrics(
  orchestration: OrchestrationState,
  finance: FinanceState,
  season = "Kharif 2026",
) {
  const seasonBookings =
    season === "all"
      ? orchestration.bookings
      : orchestration.bookings.filter((b) => b.season === season);

  const activeBookings = seasonBookings.filter((b) =>
    ["confirmed", "queued", "scheduled", "in_service"].includes(b.status),
  ).length;

  const queueDepth = getQueueDepth(orchestration, season);
  const totalQueued = queueDepth.reduce((sum, q) => sum + q.queuedCount, 0);

  const activeMachines = orchestration.machines.filter(
    (m) => m.status === "allocated" || m.status === "in_service",
  ).length;
  const fleetUtilizationPct =
    orchestration.machines.length === 0
      ? 0
      : Math.round((activeMachines / orchestration.machines.length) * 100);

  const openBreakdowns = orchestration.machines.filter((m) => m.status === "breakdown").length;
  const maintenanceDueMachines = orchestration.machines.filter(
    (m) =>
      calculateMaintenanceDue(m.engineHours, m.lastServiceEngineHours, m.serviceIntervalHours)
        .isDue,
  );

  const villageReceivables = getVillageReceivables(finance);
  const totalReceivablesPaise = villageReceivables.reduce(
    (sum, v) => sum + v.totalOutstandingPaise,
    0,
  );

  const totalRevenuePaise = finance.invoices
    .filter((i) => ["issued", "partially_paid", "paid"].includes(i.status))
    .reduce((sum, i) => sum + i.totalPaise, 0);

  const totalFuelSpendPaise = finance.expenses
    .filter((e) => e.category === "fuel")
    .reduce((sum, e) => sum + e.amountPaise, 0);

  return {
    activeBookings,
    totalQueued,
    queueDepth,
    fleetUtilizationPct,
    openBreakdowns,
    maintenanceDueMachines,
    villageReceivables,
    totalReceivablesPaise,
    totalRevenuePaise,
    totalFuelSpendPaise,
  };
}
