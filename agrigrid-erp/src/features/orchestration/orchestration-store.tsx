"use client";

import * as React from "react";
import { toast } from "sonner";

import { createInitialOrchestrationState } from "@/lib/dev/orchestration-data";
import type { OrchestrationState } from "@/lib/domain/orchestration";
import {
  addOperator as addOperatorSvc,
  addOperatorLeave as addOperatorLeaveSvc,
  allocateSchedule as allocateScheduleSvc,
  confirmBooking as confirmBookingSvc,
  createBooking as createBookingSvc,
  createWorkOrderDraft as createWorkOrderDraftSvc,
  enqueueBooking as enqueueBookingSvc,
  releaseReservations as releaseReservationsSvc,
  reorderQueue as reorderQueueSvc,
  rescheduleForRain as rescheduleForRainSvc,
} from "@/lib/services/orchestration-service";
import type {
  AllocateScheduleInput,
  CreateBookingInput,
  CreateOperatorInput,
  OperatorLeaveInput,
  RainRescheduleInput,
  ReorderQueueInput,
} from "@/lib/validation/orchestration";

type OrchestrationContextValue = {
  state: OrchestrationState;
  lastConflict: string | null;
  clearConflict: () => void;
  createBooking: (input: CreateBookingInput) => boolean;
  confirmBooking: (bookingId: string) => boolean;
  enqueueBooking: (bookingId: string) => boolean;
  reorderQueue: (input: ReorderQueueInput) => boolean;
  allocateSchedule: (input: AllocateScheduleInput) => boolean;
  releaseReservations: (bookingId: string) => boolean;
  rescheduleForRain: (input: RainRescheduleInput) => boolean;
  createWorkOrderDraft: (bookingId: string) => boolean;
  addOperator: (input: CreateOperatorInput) => boolean;
  addOperatorLeave: (input: OperatorLeaveInput) => boolean;
};

const OrchestrationContext = React.createContext<OrchestrationContextValue | null>(null);

export function OrchestrationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<OrchestrationState>(() =>
    createInitialOrchestrationState(),
  );
  const [lastConflict, setLastConflict] = React.useState<string | null>(null);

  const apply = React.useCallback(
    <T,>(
      res:
        | { ok: true; data: { state: OrchestrationState; result: T } }
        | { ok: false; error: { code: string; message: string } },
      onSuccess: (result: T) => void,
    ): boolean => {
      if (!res.ok) {
        if (
          res.error.code === "SCHEDULE_CONFLICT" ||
          res.error.code === "COMPATIBILITY_ERROR" ||
          res.error.code === "OPERATOR_UNAVAILABLE"
        ) {
          setLastConflict(res.error.message);
        }
        toast.error(res.error.message);
        return false;
      }
      setLastConflict(null);
      setState(res.data.state);
      onSuccess(res.data.result);
      return true;
    },
    [],
  );

  const value = React.useMemo<OrchestrationContextValue>(
    () => ({
      state,
      lastConflict,
      clearConflict: () => setLastConflict(null),
      createBooking: (input) =>
        apply(createBookingSvc(state, input), (b) => {
          toast.success(`Booking ${b.bookingNo} quoted (${b.serviceName}).`);
        }),
      confirmBooking: (bookingId) =>
        apply(confirmBookingSvc(state, bookingId), (conf) => {
          toast.success(`Confirmed ${conf.bookingNo} — Hindi confirmation logged.`);
        }),
      enqueueBooking: (bookingId) =>
        apply(enqueueBookingSvc(state, bookingId), ({ queuePosition }) => {
          toast.success(`Added to fair queue at position #${queuePosition}.`);
        }),
      reorderQueue: (input) =>
        apply(reorderQueueSvc(state, input), ({ newPosition }) => {
          toast.success(`Queue updated to #${newPosition} (audit entry recorded).`);
        }),
      allocateSchedule: (input) =>
        apply(allocateScheduleSvc(state, input), () => {
          toast.success("Resources allocated with travel buffer.");
        }),
      releaseReservations: (bookingId) =>
        apply(releaseReservationsSvc(state, bookingId), () => {
          toast.info("Reservations released — booking returned to confirmed.");
        }),
      rescheduleForRain: (input) =>
        apply(rescheduleForRainSvc(state, input), ({ movedCount }) => {
          toast.warning(`Rain reschedule shifted ${movedCount} booking(s) cleanly.`);
        }),
      createWorkOrderDraft: (bookingId) =>
        apply(createWorkOrderDraftSvc(state, bookingId), ({ workOrderDraftNo }) => {
          toast.success(`Work order draft ${workOrderDraftNo} created for Phase 03.`);
        }),
      addOperator: (input) =>
        apply(addOperatorSvc(state, input), () => {
          toast.success("Operator added to roster.");
        }),
      addOperatorLeave: (input) =>
        apply(addOperatorLeaveSvc(state, input), () => {
          toast.success("Operator unavailability recorded.");
        }),
    }),
    [state, lastConflict, apply],
  );

  return (
    <OrchestrationContext.Provider value={value}>{children}</OrchestrationContext.Provider>
  );
}

export function useOrchestration(): OrchestrationContextValue {
  const ctx = React.useContext(OrchestrationContext);
  if (!ctx) {
    throw new Error("useOrchestration must be used inside OrchestrationProvider");
  }
  return ctx;
}
