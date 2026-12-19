import {
  calculateDamageDeduction,
  isRentalOverdue,
  type FleetState,
  type Machine,
} from "@/lib/domain/fleet";
import type { ServiceResult } from "@/lib/services/interfaces";
import type {
  AdjustPartsStockInput,
  CheckoutToolInput,
  CompleteMaintenanceInput,
  RegisterMachineInput,
  ReportBreakdownInput,
  ReturnToolInput,
} from "@/lib/validation/fleet";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export type FleetTransition<T> = ServiceResult<{ state: FleetState; result: T }>;

/**
 * Registers a new machine (tractor, combine, or straw reaper) into the fleet.
 */
export function registerMachine(
  state: FleetState,
  input: RegisterMachineInput,
): FleetTransition<Machine> {
  const regExists = state.machines.some(
    (m) => m.registrationNo.toLowerCase() === input.registrationNo.trim().toLowerCase(),
  );
  if (regExists) {
    return {
      ok: false,
      error: {
        code: "DUPLICATE_REG_NO",
        message: `Registration number ${input.registrationNo} already exists.`,
      },
    };
  }

  const now = new Date().toISOString();
  const machine: Machine = {
    id: makeId("m"),
    name: input.name.trim(),
    category: input.category,
    registrationNo: input.registrationNo.trim().toUpperCase(),
    makeModel: input.makeModel.trim(),
    yearOfPurchase: input.yearOfPurchase,
    status: input.status,
    engineHours: input.engineHours,
    lastServiceEngineHours: input.engineHours,
    serviceIntervalHours: input.serviceIntervalHours,
    lastMeterReadingAt: now,
  };

  return {
    ok: true,
    data: {
      state: {
        ...state,
        machines: [machine, ...state.machines],
        maintenanceSchedules: [
          {
            id: makeId("ms"),
            machineId: machine.id,
            taskName: `${input.serviceIntervalHours}-hr Periodic Engine Service`,
            intervalEngineHours: input.serviceIntervalHours,
            lastServiceEngineHours: input.engineHours,
            isActive: true,
          },
          ...state.maintenanceSchedules,
        ],
      },
      result: machine,
    },
  };
}

/**
 * Updates the current hour-meter snapshot from the latest Phase 03 meter reading.
 * Engine hours are monotonic (cannot decrease below the current snapshot).
 */
export function updateHourMeterSnapshot(
  state: FleetState,
  machineId: string,
  newEngineHours: number,
): FleetTransition<{ machineId: string; engineHours: number }> {
  const machine = state.machines.find((m) => m.id === machineId);
  if (!machine) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Machine not found." } };
  }
  if (newEngineHours < machine.engineHours) {
    return {
      ok: false,
      error: {
        code: "INVALID_METER_READING",
        message: `New reading (${newEngineHours} hrs) cannot be less than current snapshot (${machine.engineHours} hrs).`,
      },
    };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    data: {
      state: {
        ...state,
        machines: state.machines.map((m) =>
          m.id === machineId ? { ...m, engineHours: newEngineHours, lastMeterReadingAt: now } : m,
        ),
      },
      result: { machineId, engineHours: newEngineHours },
    },
  };
}

/**
 * Toggles a machine↔implement compatibility pair.
 * Hard-blocks non-tractor machines from pairing with tractor-mounted implements.
 */
export function toggleCompatibility(
  state: FleetState,
  machineId: string,
  implementId: string,
): FleetTransition<{ compatible: boolean }> {
  const machine = state.machines.find((m) => m.id === machineId);
  const implement = state.implements.find((i) => i.id === implementId);

  if (!machine || !implement) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Machine or implement not found." } };
  }
  if (machine.category !== "tractor") {
    return {
      ok: false,
      error: {
        code: "INCOMPATIBLE_CATEGORY",
        message: `${machine.name} (${machine.category}) cannot be paired with ${implement.name}. Only tractors tow seed drills.`,
      },
    };
  }

  const exists = state.compatibility.some(
    (p) => p.machineId === machineId && p.implementId === implementId,
  );
  const compatibility = exists
    ? state.compatibility.filter((p) => !(p.machineId === machineId && p.implementId === implementId))
    : [...state.compatibility, { machineId, implementId }];

  return {
    ok: true,
    data: {
      state: { ...state, compatibility },
      result: { compatible: !exists },
    },
  };
}

/**
 * Checks out a small tool:
 * - Verifies qtyAvailable > 0
 * - Decrements qtyAvailable by 1
 * - Creates rental, deposit header (for Phase 05 settlement), and checkout condition report
 */
export function checkoutTool(
  state: FleetState,
  input: CheckoutToolInput,
): FleetTransition<{ rentalId: string; rentalNo: string }> {
  const tool = state.tools.find((t) => t.id === input.toolId);
  if (!tool) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Tool not found." } };
  }
  if (tool.qtyAvailable <= 0) {
    return {
      ok: false,
      error: { code: "OUT_OF_STOCK", message: `${tool.name} has no available units to check out.` },
    };
  }

  const now = new Date().toISOString();
  const rentalId = makeId("tr");
  const rentalNo = `TR-${106 + state.toolRentals.length}`;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        tools: state.tools.map((t) =>
          t.id === tool.id ? { ...t, qtyAvailable: t.qtyAvailable - 1 } : t,
        ),
        toolRentals: [
          {
            id: rentalId,
            rentalNo,
            toolId: tool.id,
            customerId: input.customerId,
            status: "checked_out",
            dailyRateInr: tool.dailyRateInr,
            depositInr: input.depositInr,
            checkedOutAt: now,
            dueBackAt: new Date(input.dueBackAt).toISOString(),
            lateFeeInr: 0,
          },
          ...state.toolRentals,
        ],
        deposits: [
          {
            id: makeId("dep"),
            toolRentalId: rentalId,
            amountInr: input.depositInr,
            deductedInr: 0,
            refundDueInr: input.depositInr,
            customerBalanceDueInr: 0,
            status: "held",
            createdAt: now,
          },
          ...state.deposits,
        ],
        conditionReports: [
          {
            id: makeId("cr"),
            toolRentalId: rentalId,
            phase: "checkout",
            conditionGrade: input.conditionGrade,
            damageCodes: [],
            notes: input.notes || "Checked out in working condition.",
            damageDeductionInr: 0,
            recordedAt: now,
          },
          ...state.conditionReports,
        ],
      },
      result: { rentalId, rentalNo },
    },
  };
}

/**
 * Returns a rented tool:
 * - Increments qtyAvailable by 1
 * - Records return condition report with damage codes
 * - Calculates deposit deduction & flags if deposit is insufficient (Phase 05 handles settlement)
 */
export function returnTool(
  state: FleetState,
  input: ReturnToolInput,
): FleetTransition<{
  deductionInr: number;
  depositRefundInr: number;
  customerBalanceDueInr: number;
  depositInsufficient: boolean;
}> {
  const rental = state.toolRentals.find((r) => r.id === input.toolRentalId);
  if (!rental) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Tool rental not found." } };
  }
  if (rental.status === "returned") {
    return { ok: false, error: { code: "ALREADY_RETURNED", message: "Rental already returned." } };
  }

  const now = new Date().toISOString();
  const calc = calculateDamageDeduction(
    rental.depositInr,
    input.damageCodes,
    input.manualDeductionInr,
  );

  const nextDepositStatus =
    calc.deductionInr === 0
      ? "refunded"
      : calc.depositInsufficient
        ? "forfeited"
        : "pending_settlement";

  const notification =
    calc.deductionInr > 0
      ? {
          id: makeId("notif"),
          channel: "in_app" as const,
          targetRole: "manager" as const,
          title: `Deposit Deduction Logged: ${rental.rentalNo}`,
          body: calc.depositInsufficient
            ? `Damage ₹${calc.deductionInr} exceeds deposit ₹${rental.depositInr}. Customer balance due: ₹${calc.customerBalanceDueInr} (Phase 05 settlement).`
            : `Damage deduction ₹${calc.deductionInr} queued for Phase 05 deposit settlement. Refund due: ₹${calc.depositRefundInr}.`,
          createdAt: now,
          read: false,
        }
      : null;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        tools: state.tools.map((t) =>
          t.id === rental.toolId
            ? { ...t, qtyAvailable: Math.min(t.qtyTotal, t.qtyAvailable + 1) }
            : t,
        ),
        toolRentals: state.toolRentals.map((r) =>
          r.id === rental.id ? { ...r, status: "returned", returnedAt: now } : r,
        ),
        deposits: state.deposits.map((d) =>
          d.toolRentalId === rental.id
            ? {
                ...d,
                deductedInr: calc.deductionInr,
                refundDueInr: calc.depositRefundInr,
                customerBalanceDueInr: calc.customerBalanceDueInr,
                status: nextDepositStatus,
              }
            : d,
        ),
        conditionReports: [
          {
            id: makeId("cr"),
            toolRentalId: rental.id,
            phase: "return",
            conditionGrade: input.conditionGrade,
            damageCodes: input.damageCodes,
            notes: input.notes || "Returned and inspected.",
            damageDeductionInr: calc.deductionInr,
            recordedAt: now,
          },
          ...state.conditionReports,
        ],
        notifications: notification ? [notification, ...state.notifications] : state.notifications,
      },
      result: calc,
    },
  };
}

/**
 * Overdue sweep job: marks any unreturned rental with dueBackAt < now as overdue
 * and emits a dispatcher notification for newly overdue rentals.
 */
export function runOverdueCheck(
  state: FleetState,
  now: Date = new Date(),
): FleetTransition<{ markedCount: number }> {
  let markedCount = 0;
  const newNotifications = [...state.notifications];

  const toolRentals = state.toolRentals.map((r) => {
    if (r.status === "checked_out" && isRentalOverdue(r.dueBackAt, r.status, now)) {
      markedCount += 1;
      const tool = state.tools.find((t) => t.id === r.toolId);
      newNotifications.unshift({
        id: makeId("notif"),
        channel: "in_app",
        targetRole: "dispatcher",
        title: `Overdue Tool Rental: ${r.rentalNo}`,
        body: `${tool?.name ?? "Tool"} passed due date. Deposit ₹${r.depositInr} remains held.`,
        createdAt: now.toISOString(),
        read: false,
      });
      return { ...r, status: "overdue" as const };
    }
    return r;
  });

  return {
    ok: true,
    data: {
      state: { ...state, toolRentals, notifications: newNotifications },
      result: { markedCount },
    },
  };
}

/**
 * Completes a maintenance work order from an engine-hour schedule.
 * Optionally consumes spare parts and logs an inventory movement.
 */
export function completeMaintenance(
  state: FleetState,
  input: CompleteMaintenanceInput,
): FleetTransition<{ workOrderRef: string }> {
  const schedule = state.maintenanceSchedules.find((s) => s.id === input.scheduleId);
  if (!schedule) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Maintenance schedule not found." } };
  }
  const machine = state.machines.find((m) => m.id === schedule.machineId);
  if (!machine) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Machine not found." } };
  }

  let spareParts = state.spareParts;
  let inventoryMovements = state.inventoryMovements;
  const qty = Number(input.sparePartQty ?? 0);

  if (input.sparePartId && qty > 0) {
    const part = state.spareParts.find((p) => p.id === input.sparePartId);
    if (!part) {
      return { ok: false, error: { code: "PART_NOT_FOUND", message: "Spare part not found." } };
    }
    if (part.quantityOnHand < qty) {
      return {
        ok: false,
        error: {
          code: "INSUFFICIENT_STOCK",
          message: `Only ${part.quantityOnHand} ${part.unit} of ${part.name} in stock.`,
        },
      };
    }

    spareParts = spareParts.map((p) =>
      p.id === part.id ? { ...p, quantityOnHand: Number((p.quantityOnHand - qty).toFixed(2)) } : p,
    );
    inventoryMovements = [
      {
        id: makeId("mv"),
        sparePartId: part.id,
        quantityDelta: -qty,
        reason: `Consumed on maintenance for ${machine.name} (${schedule.taskName})`,
        createdAt: new Date().toISOString(),
      },
      ...inventoryMovements,
    ];
  }

  const now = new Date().toISOString();
  const workOrderRef = `MWO-${203 + state.maintenanceWorkOrders.length}`;

  return {
    ok: true,
    data: {
      state: {
        ...state,
        machines: state.machines.map((m) =>
          m.id === machine.id
            ? {
                ...m,
                lastServiceEngineHours: m.engineHours,
                status: m.status === "maintenance" ? "available" : m.status,
              }
            : m,
        ),
        maintenanceSchedules: state.maintenanceSchedules.map((s) =>
          s.id === schedule.id ? { ...s, lastServiceEngineHours: machine.engineHours } : s,
        ),
        maintenanceWorkOrders: [
          {
            id: makeId("mwo"),
            workOrderRef,
            scheduleId: schedule.id,
            machineId: machine.id,
            taskName: schedule.taskName,
            engineHoursAtService: machine.engineHours,
            costInr: input.costInr,
            sparePartId: input.sparePartId || undefined,
            sparePartQty: qty > 0 ? qty : undefined,
            notes: input.notes || "Completed scheduled engine-hour maintenance.",
            status: "completed",
            performedAt: now,
          },
          ...state.maintenanceWorkOrders,
        ],
        spareParts,
        inventoryMovements,
      },
      result: { workOrderRef },
    },
  };
}

/**
 * Reports a breakdown incident:
 * - Sets the machine status to `breakdown` (down) until resolved
 * - Emits a mechanic-targeted notification immediately
 */
export function reportBreakdown(
  state: FleetState,
  input: ReportBreakdownInput,
): FleetTransition<{ incidentId: string; notificationId: string }> {
  const machine = state.machines.find((m) => m.id === input.machineId);
  if (!machine) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Machine not found." } };
  }

  const now = new Date().toISOString();
  const incidentId = makeId("bd");
  const incidentNo = `BD-${302 + state.breakdowns.length}`;
  const notificationId = makeId("notif");

  return {
    ok: true,
    data: {
      state: {
        ...state,
        machines: state.machines.map((m) =>
          m.id === machine.id ? { ...m, status: "breakdown" } : m,
        ),
        breakdowns: [
          {
            id: incidentId,
            incidentNo,
            machineId: machine.id,
            workOrderRef: input.workOrderRef?.trim() || undefined,
            severity: input.severity,
            status: "open",
            description: input.description.trim(),
            reportedByRole: "operator",
            reportedAt: now,
            mechanicNotifiedAt: now,
          },
          ...state.breakdowns,
        ],
        notifications: [
          {
            id: notificationId,
            channel: "in_app",
            targetRole: "mechanic",
            title: `Breakdown Alert: ${machine.name} DOWN (${input.severity.toUpperCase()})`,
            body: `${input.description.trim()} — Locked from new reservations until cleared.`,
            createdAt: now,
            read: false,
          },
          ...state.notifications,
        ],
      },
      result: { incidentId, notificationId },
    },
  };
}

/**
 * Resolves a breakdown incident and clears the machine back to available
 * (only if no other open breakdown exists for that machine).
 */
export function resolveBreakdown(
  state: FleetState,
  incidentId: string,
  resolutionNotes = "Repaired and tested ready for dispatch.",
): FleetTransition<{ machineStatus: string }> {
  const incident = state.breakdowns.find((b) => b.id === incidentId);
  if (!incident) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Breakdown incident not found." } };
  }

  const now = new Date().toISOString();
  const breakdowns = state.breakdowns.map((b) =>
    b.id === incidentId
      ? { ...b, status: "resolved" as const, resolvedAt: now, resolutionNotes }
      : b,
  );

  const stillBroken = breakdowns.some(
    (b) => b.machineId === incident.machineId && b.status !== "resolved",
  );

  return {
    ok: true,
    data: {
      state: {
        ...state,
        breakdowns,
        machines: state.machines.map((m) =>
          m.id === incident.machineId && !stillBroken ? { ...m, status: "available" } : m,
        ),
      },
      result: { machineStatus: stillBroken ? "breakdown" : "available" },
    },
  };
}

/**
 * Adjusts spare parts stock (positive for restock, negative for repair use)
 * and appends an inventory movement record.
 */
export function adjustPartsStock(
  state: FleetState,
  input: AdjustPartsStockInput,
): FleetTransition<{ quantityOnHand: number }> {
  const part = state.spareParts.find((p) => p.id === input.sparePartId);
  if (!part) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Spare part not found." } };
  }

  const nextQty = Number((part.quantityOnHand + input.quantityDelta).toFixed(2));
  if (nextQty < 0) {
    return {
      ok: false,
      error: {
        code: "NEGATIVE_STOCK",
        message: `Adjustment would result in negative stock (${nextQty} ${part.unit}).`,
      },
    };
  }

  return {
    ok: true,
    data: {
      state: {
        ...state,
        spareParts: state.spareParts.map((p) =>
          p.id === part.id ? { ...p, quantityOnHand: nextQty } : p,
        ),
        inventoryMovements: [
          {
            id: makeId("mv"),
            sparePartId: part.id,
            quantityDelta: input.quantityDelta,
            reason: input.reason.trim(),
            createdAt: new Date().toISOString(),
          },
          ...state.inventoryMovements,
        ],
      },
      result: { quantityOnHand: nextQty },
    },
  };
}
