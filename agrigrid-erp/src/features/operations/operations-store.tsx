"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useWorkspace } from "@/features/workspace/workspace-context";
import type { OperationsState } from "@/lib/domain/operations";
import type { ServiceResult } from "@/lib/services/interfaces";
import {
  completeWorkOrderRecord,
  confirmFarmerRecord,
  deleteFuelRecord,
  markFollowUpRecord,
  pauseWorkOrderRecord,
  recordFuelRecord,
  recordMeasurementRecord,
  recordMeterRecord,
  resolveDisputeRecord,
  startWorkOrderRecord,
} from "@/lib/server/workspace-mutate";
import type {
  FarmerConfirmationInput,
  FuelEntryInput,
  JobMeasurementInput,
  MeterReadingInput,
} from "@/lib/validation/operations";

type OperationsContextValue = {
  state: OperationsState;
  startWorkOrder: (workOrderId: string, meterStart?: number) => Promise<boolean>;
  pauseWorkOrder: (
    workOrderId: string,
    reason: "rain" | "breakdown" | "operator_wait",
    details?: { description?: string; severity?: "low" | "medium" | "high" | "critical" },
  ) => Promise<boolean>;
  recordMeterReading: (input: MeterReadingInput) => Promise<boolean>;
  recordJobMeasurement: (input: JobMeasurementInput) => Promise<boolean>;
  resolveDispute: (workOrderId: string, agreedAcres: number) => Promise<boolean>;
  recordFuel: (input: FuelEntryInput) => Promise<boolean>;
  deleteFuel: (fuelEntryId: string) => Promise<boolean>;
  recordFarmerConfirmation: (input: FarmerConfirmationInput) => Promise<boolean>;
  completeWorkOrder: (workOrderId: string, operatorHours?: number) => Promise<boolean>;
  markFollowUpBooked: (followUpId: string) => Promise<boolean>;
};

const OperationsContext = React.createContext<OperationsContextValue | null>(null);

export function OperationsProvider({ children }: { children: React.ReactNode }) {
  const initial = useWorkspace().operations;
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

  const value = React.useMemo<OperationsContextValue>(
    () => ({
      state,
      startWorkOrder: (id, start) => persist(startWorkOrderRecord(id, start), "Work order started."),
      pauseWorkOrder: (id, reason, details) =>
        persist(
          pauseWorkOrderRecord(id, reason, details),
          reason === "breakdown"
            ? "Work order paused and breakdown alert sent to mechanics."
            : "Work order paused.",
        ),
      recordMeterReading: (input) => persist(recordMeterRecord(input), "Meter reading saved."),
      recordJobMeasurement: (input) => persist(recordMeasurementRecord(input), "Acreage saved."),
      resolveDispute: (id, acres) => persist(resolveDisputeRecord(id, acres), "Dispute resolved."),
      recordFuel: (input) => persist(recordFuelRecord(input), "Fuel saved."),
      deleteFuel: (id) => persist(deleteFuelRecord(id), "Fuel log deleted."),
      recordFarmerConfirmation: (input) => persist(confirmFarmerRecord(input), "Farmer confirmation saved."),
      completeWorkOrder: (id, operatorHours) =>
        persist(completeWorkOrderRecord(id, operatorHours), "Job completed and draft invoice created."),
      markFollowUpBooked: (id) => persist(markFollowUpRecord(id), "Follow-up marked booked."),
    }),
    [state, persist],
  );

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}

export function useOperations(): OperationsContextValue {
  const ctx = React.useContext(OperationsContext);
  if (!ctx) throw new Error("useOperations must be used inside OperationsProvider");
  return ctx;
}
