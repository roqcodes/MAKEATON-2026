import { calculateMaintenanceDue, formatInr, type FleetState } from "@/lib/domain/fleet";

export type FleetMetrics = {
  machineCount: number;
  machinesAvailable: number;
  machinesDown: number;
  machinesInService: number;
  maintenanceDue: number;
  maintenanceDueSoon: number;
  openBreakdowns: number;
  toolUnitsAvailable: number;
  toolUnitsRented: number;
  activeRentals: number;
  overdueRentals: number;
  depositsHeldInr: number;
  lowStockParts: number;
};

export function computeFleetMetrics(state: FleetState): FleetMetrics {
  let maintenanceDue = 0;
  let maintenanceDueSoon = 0;
  for (const s of state.maintenanceSchedules) {
    if (!s.isActive) continue;
    const m = state.machines.find((x) => x.id === s.machineId);
    if (!m) continue;
    const calc = calculateMaintenanceDue(
      m.engineHours,
      s.lastServiceEngineHours,
      s.intervalEngineHours,
    );
    if (calc.isDue) maintenanceDue += 1;
    else if (calc.isDueSoon) maintenanceDueSoon += 1;
  }

  const totalToolUnits = state.tools.reduce((sum, t) => sum + t.qtyTotal, 0);
  const availableToolUnits = state.tools.reduce((sum, t) => sum + t.qtyAvailable, 0);

  return {
    machineCount: state.machines.length,
    machinesAvailable: state.machines.filter((m) => m.status === "available").length,
    machinesDown: state.machines.filter((m) => m.status === "breakdown").length,
    machinesInService: state.machines.filter(
      (m) => m.status === "in_service" || m.status === "allocated",
    ).length,
    maintenanceDue,
    maintenanceDueSoon,
    openBreakdowns: state.breakdowns.filter((b) => b.status !== "resolved").length,
    toolUnitsAvailable: availableToolUnits,
    toolUnitsRented: totalToolUnits - availableToolUnits,
    activeRentals: state.toolRentals.filter((r) => r.status === "checked_out").length,
    overdueRentals: state.toolRentals.filter((r) => r.status === "overdue").length,
    depositsHeldInr: state.deposits
      .filter((d) => d.status === "held" || d.status === "pending_settlement")
      .reduce((sum, d) => sum + d.amountInr, 0),
    lowStockParts: state.spareParts.filter((p) => p.quantityOnHand <= p.reorderLevel).length,
  };
}

export function formatHeldDeposits(inr: number): string {
  if (inr >= 100_000) return formatInr(inr);
  return `₹${inr.toLocaleString("en-IN")}`;
}