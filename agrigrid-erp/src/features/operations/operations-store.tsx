"use client";

import * as React from "react";
import { toast } from "sonner";

import { createInitialOperationsState } from "@/lib/dev/operations-data";
import type { OperationsState } from "@/lib/domain/operations";
import {
  completeWorkOrder as completeWorkOrderSvc,
  markFollowUpBooked as markFollowUpBookedSvc,
  pauseWorkOrder as pauseWorkOrderSvc,
  recordFarmerConfirmation as recordFarmerConfirmationSvc,
  recordFuel as recordFuelSvc,
  recordJobMeasurement as recordJobMeasurementSvc,
  recordMeterReading as recordMeterReadingSvc,
  resolveDispute as resolveDisputeSvc,
  startWorkOrder as startWorkOrderSvc,
} from "@/lib/services/operations-service";
import type {
  FarmerConfirmationInput,
  FuelEntryInput,
  JobMeasurementInput,
  MeterReadingInput,
} from "@/lib/validation/operations";

type OperationsContextValue = {
  state: OperationsState;
  startWorkOrder: (workOrderId: string, meterStart?: number) => boolean;
  pauseWorkOrder: (workOrderId: string, reason: "rain" | "breakdown" | "operator_wait") => boolean;
  recordMeterReading: (input: MeterReadingInput) => boolean;
  recordJobMeasurement: (input: JobMeasurementInput) => boolean;
  resolveDispute: (workOrderId: string, agreedAcres: number) => boolean;
  recordFuel: (input: FuelEntryInput) => boolean;
  recordFarmerConfirmation: (input: FarmerConfirmationInput) => boolean;
  completeWorkOrder: (workOrderId: string) => boolean;
  markFollowUpBooked: (followUpId: string) => boolean;
};

const OperationsContext = React.createContext<OperationsContextValue | null>(null);

export function OperationsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<OperationsState>(() =>
    createInitialOperationsState(),
  );

  const apply = React.useCallback(
    <T,>(
      res:
        | { ok: true; data: { state: OperationsState; result: T } }
        | { ok: false; error: { code: string; message: string } },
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

  const value = React.useMemo<OperationsContextValue>(
    () => ({
      state,
      startWorkOrder: (id, start) =>
        apply(startWorkOrderSvc(state, id, start), () => {
          toast.success("Work order started.");
        }),
      pauseWorkOrder: (id, reason) =>
        apply(pauseWorkOrderSvc(state, id, reason), () => {
          toast.warning(`Work order paused (${reason}).`);
        }),
      recordMeterReading: (input) =>
        apply(recordMeterReadingSvc(state, input), () => {
          toast.success(`Recorded ${input.readingType} meter: ${input.engineHours} hrs.`);
        }),
      recordJobMeasurement: (input) =>
        apply(recordJobMeasurementSvc(state, input), ({ disputed }) => {
          if (disputed) {
            toast.warning("Disputed acreage flagged — auto-billing blocked.");
          } else {
            toast.success(`Recorded ${input.areaAcres} acres.`);
          }
        }),
      resolveDispute: (id, acres) =>
        apply(resolveDisputeSvc(state, id, acres), () => {
          toast.success(`Dispute resolved at ${acres} acres.`);
        }),
      recordFuel: (input) =>
        apply(recordFuelSvc(state, input), ({ costInr }) => {
          toast.success(`Diesel logged (${input.liters} L · ₹${costInr}).`);
        }),
      recordFarmerConfirmation: (input) =>
        apply(recordFarmerConfirmationSvc(state, input), () => {
          toast.success(`Farmer confirmation captured (${input.method.toUpperCase()}).`);
        }),
      completeWorkOrder: (id) =>
        apply(completeWorkOrderSvc(state, id), ({ followUpCreated }) => {
          toast.success(
            followUpCreated
              ? "Completed! Straw reaper follow-up suggested."
              : "Work order completed — ready for Phase 05 billing.",
          );
        }),
      markFollowUpBooked: (id) =>
        apply(markFollowUpBookedSvc(state, id), () => {
          toast.success("Straw reaper follow-up marked booked.");
        }),
    }),
    [state, apply],
  );

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}

export function useOperations(): OperationsContextValue {
  const ctx = React.useContext(OperationsContext);
  if (!ctx) throw new Error("useOperations must be used inside OperationsProvider");
  return ctx;
}
