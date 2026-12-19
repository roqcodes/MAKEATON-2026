"use client";

import * as React from "react";
import { toast } from "sonner";

import { createInitialFleetState } from "@/lib/dev/fleet-data";
import type { FleetState } from "@/lib/domain/fleet";
import {
  adjustPartsStock as adjustPartsStockSvc,
  checkoutTool as checkoutToolSvc,
  completeMaintenance as completeMaintenanceSvc,
  registerMachine as registerMachineSvc,
  reportBreakdown as reportBreakdownSvc,
  resolveBreakdown as resolveBreakdownSvc,
  returnTool as returnToolSvc,
  runOverdueCheck as runOverdueCheckSvc,
  toggleCompatibility as toggleCompatibilitySvc,
  updateHourMeterSnapshot as updateHourMeterSnapshotSvc,
} from "@/lib/services/fleet-service";
import type {
  AdjustPartsStockInput,
  CheckoutToolInput,
  CompleteMaintenanceInput,
  RegisterMachineInput,
  ReportBreakdownInput,
  ReturnToolInput,
} from "@/lib/validation/fleet";

type FleetContextValue = {
  state: FleetState;
  registerMachine: (input: RegisterMachineInput) => boolean;
  updateHourMeterSnapshot: (machineId: string, newEngineHours: number) => boolean;
  toggleCompatibility: (machineId: string, implementId: string) => boolean;
  checkoutTool: (input: CheckoutToolInput) => boolean;
  returnTool: (input: ReturnToolInput) => boolean;
  runOverdueCheck: () => number;
  completeMaintenance: (input: CompleteMaintenanceInput) => boolean;
  reportBreakdown: (input: ReportBreakdownInput) => boolean;
  resolveBreakdown: (incidentId: string, resolutionNotes?: string) => boolean;
  adjustPartsStock: (input: AdjustPartsStockInput) => boolean;
  markNotificationRead: (notificationId: string) => void;
};

const FleetContext = React.createContext<FleetContextValue | null>(null);

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<FleetState>(() => createInitialFleetState());

  const apply = React.useCallback(
    <T,>(
      res: { ok: true; data: { state: FleetState; result: T } } | { ok: false; error: { code: string; message: string } },
      onSuccess: (result: T) => void,
    ): boolean => {
      if (!res.ok) {
        toast.error(res.error.message);
        return false;
      }
      setState(res.data.state);
      onSuccess(res.data.result);
      return true;
    },
    [],
  );

  const value = React.useMemo<FleetContextValue>(
    () => ({
      state,
      registerMachine: (input) =>
        apply(registerMachineSvc(state, input), (machine) => {
          toast.success(`Registered ${machine.name} (${machine.registrationNo})`);
        }),
      updateHourMeterSnapshot: (machineId, newEngineHours) =>
        apply(updateHourMeterSnapshotSvc(state, machineId, newEngineHours), ({ engineHours }) => {
          toast.success(`Hour meter snapshot updated to ${engineHours} hrs`);
        }),
      toggleCompatibility: (machineId, implementId) =>
        apply(toggleCompatibilitySvc(state, machineId, implementId), ({ compatible }) => {
          toast.success(compatible ? "Compatibility pair enabled" : "Compatibility pair removed");
        }),
      checkoutTool: (input) =>
        apply(checkoutToolSvc(state, input), ({ rentalNo }) => {
          toast.success(`Tool checked out — ${rentalNo} created & deposit held`);
        }),
      returnTool: (input) =>
        apply(returnToolSvc(state, input), (res) => {
          if (res.depositInsufficient) {
            toast.warning(
              `Returned with damage ₹${res.deductionInr}. Deposit insufficient — ₹${res.customerBalanceDueInr} balance logged for Phase 05.`,
            );
          } else if (res.deductionInr > 0) {
            toast.success(
              `Returned. Deduction ₹${res.deductionInr} recorded; ₹${res.depositRefundInr} refund queued for Phase 05.`,
            );
          } else {
            toast.success("Tool returned in good condition — full deposit eligible for refund.");
          }
        }),
      runOverdueCheck: () => {
        const res = runOverdueCheckSvc(state);
        if (!res.ok) return 0;
        setState(res.data.state);
        const count = res.data.result.markedCount;
        if (count > 0) {
          toast.warning(`Marked ${count} tool rental(s) overdue and notified dispatcher.`);
        } else {
          toast.info("All active tool rentals are within due date.");
        }
        return count;
      },
      completeMaintenance: (input) =>
        apply(completeMaintenanceSvc(state, input), ({ workOrderRef }) => {
          toast.success(`Maintenance completed (${workOrderRef}) — hour counter reset.`);
        }),
      reportBreakdown: (input) =>
        apply(reportBreakdownSvc(state, input), () => {
          toast.warning("Breakdown logged — machine set DOWN & mechanic alerted.");
        }),
      resolveBreakdown: (incidentId, resolutionNotes) =>
        apply(resolveBreakdownSvc(state, incidentId, resolutionNotes), ({ machineStatus }) => {
          toast.success(
            machineStatus === "available"
              ? "Breakdown resolved — machine cleared to available."
              : "Incident resolved (another open incident keeps machine DOWN).",
          );
        }),
      adjustPartsStock: (input) =>
        apply(adjustPartsStockSvc(state, input), ({ quantityOnHand }) => {
          toast.success(`Stock updated — ${quantityOnHand} on hand.`);
        }),
      markNotificationRead: (notificationId) => {
        setState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: true } : n,
          ),
        }));
      },
    }),
    [state, apply],
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet(): FleetContextValue {
  const ctx = React.useContext(FleetContext);
  if (!ctx) {
    throw new Error("useFleet must be used inside FleetProvider");
  }
  return ctx;
}
