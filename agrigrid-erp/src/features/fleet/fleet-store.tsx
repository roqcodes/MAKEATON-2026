"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useWorkspace } from "@/features/workspace/workspace-context";
import type { FleetState } from "@/lib/domain/fleet";
import type { ServiceResult } from "@/lib/services/interfaces";
import {
  adjustPartsRecord,
  approveReservedToolRecord,
  cancelToolRentalRecord,
  checkoutToolRecord,
  completeMaintenanceRecord,
  markNotificationReadRecord,
  registerImplementRecord,
  registerMachineRecord,
  registerToolRecord,
  reportBreakdownRecord,
  resolveBreakdownRecord,
  returnToolRecord,
  runOverdueCheckRecord,
  toggleCompatibilityRecord,
  updateHourMeterRecord,
  updateImplementRecord,
  updateMachineRecord,
} from "@/lib/server/workspace-mutate";
import type {
  AdjustPartsStockInput,
  CheckoutToolInput,
  CompleteMaintenanceInput,
  RegisterImplementInput,
  RegisterMachineInput,
  RegisterToolInput,
  ReportBreakdownInput,
  ReturnToolInput,
  UpdateImplementInput,
  UpdateMachineInput,
} from "@/lib/validation/fleet";

type FleetContextValue = {
  state: FleetState;
  registerMachine: (input: RegisterMachineInput) => Promise<boolean>;
  updateMachine: (input: UpdateMachineInput) => Promise<boolean>;
  registerImplement: (input: RegisterImplementInput) => Promise<boolean>;
  updateImplement: (input: UpdateImplementInput) => Promise<boolean>;
  registerTool: (input: RegisterToolInput) => Promise<boolean>;
  updateHourMeterSnapshot: (machineId: string, newEngineHours: number) => Promise<boolean>;
  toggleCompatibility: (machineId: string, implementId: string) => Promise<boolean>;
  checkoutTool: (input: CheckoutToolInput) => Promise<boolean>;
  approveReservedTool: (
    rentalId: string,
    details?: { conditionGrade?: string; notes?: string; photoDataUrl?: string },
  ) => Promise<boolean>;
  cancelToolRental: (rentalId: string) => Promise<boolean>;
  returnTool: (input: ReturnToolInput) => Promise<boolean>;
  runOverdueCheck: () => Promise<number>;
  completeMaintenance: (input: CompleteMaintenanceInput) => Promise<boolean>;
  reportBreakdown: (input: ReportBreakdownInput) => Promise<boolean>;
  resolveBreakdown: (incidentId: string, resolutionNotes?: string) => Promise<boolean>;
  adjustPartsStock: (input: AdjustPartsStockInput) => Promise<boolean>;
  markNotificationRead: (notificationId: string) => void;
};

const FleetContext = React.createContext<FleetContextValue | null>(null);

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const initial = useWorkspace().fleet;
  const router = useRouter();
  const [state, setState] = React.useState(initial);
  React.useEffect(() => setState(initial), [initial]);

  const persist = React.useCallback(
    async (pending: Promise<ServiceResult<unknown>>, success: string) => {
      const res = await pending;
      if (!res.ok) {
        toast.error(res.error.message);
        return false;
      }
      toast.success(success);
      router.refresh();
      return true;
    },
    [router],
  );

  const value = React.useMemo<FleetContextValue>(
    () => ({
      state,
      registerMachine: (input) => persist(registerMachineRecord(input), "Machine saved."),
      updateMachine: (input) => persist(updateMachineRecord(input), "Machine updated."),
      registerImplement: (input) =>
        persist(registerImplementRecord(input), "Implement added and paired with tractors."),
      updateImplement: (input) => persist(updateImplementRecord(input), "Implement updated."),
      registerTool: (input) => persist(registerToolRecord(input), "Tool added to catalogue."),
      updateHourMeterSnapshot: (id, hours) => persist(updateHourMeterRecord(id, hours), "Hour meter saved."),
      toggleCompatibility: (machineId, implementId) =>
        persist(toggleCompatibilityRecord(machineId, implementId), "Compatibility updated."),
      checkoutTool: (input) => persist(checkoutToolRecord(input), "Tool checked out."),
      approveReservedTool: (id, details) =>
        persist(approveReservedToolRecord(id, details), "Tool reservation checked out."),
      cancelToolRental: (id) => persist(cancelToolRentalRecord(id), "Tool rental cancelled."),
      returnTool: (input) => persist(returnToolRecord(input), "Tool returned."),
      runOverdueCheck: async () => {
        const res = await runOverdueCheckRecord();
        if (!res.ok) {
          toast.error(res.error.message);
          return 0;
        }
        if (res.data.markedCount > 0) toast.warning(`${res.data.markedCount} rental(s) marked overdue.`);
        router.refresh();
        return res.data.markedCount;
      },
      completeMaintenance: (input) => persist(completeMaintenanceRecord(input), "Maintenance recorded."),
      reportBreakdown: (input) => persist(reportBreakdownRecord(input), "Breakdown recorded."),
      resolveBreakdown: (id) => persist(resolveBreakdownRecord(id), "Breakdown resolved."),
      adjustPartsStock: (input) => persist(adjustPartsRecord(input), "Stock updated."),
      markNotificationRead: (notificationId) => {
        setState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: true } : n,
          ),
        }));
        void markNotificationReadRecord(notificationId);
      },
    }),
    [state, persist, router],
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet(): FleetContextValue {
  const ctx = React.useContext(FleetContext);
  if (!ctx) throw new Error("useFleet must be used inside FleetProvider");
  return ctx;
}
