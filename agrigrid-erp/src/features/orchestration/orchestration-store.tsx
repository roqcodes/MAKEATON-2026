"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useWorkspace } from "@/features/workspace/workspace-context";
import type { OrchestrationState } from "@/lib/domain/orchestration";
import type { ServiceResult } from "@/lib/services/interfaces";
import {
  addOperatorLeaveRecord,
  addOperatorRecord,
  allocateScheduleRecord,
  cancelBookingRecord,
  confirmBookingRecord,
  enqueueBookingRecord,
  markNoShowRecord,
  releaseReservationsRecord,
  reorderQueueRecord,
  rescheduleForRainRecord,
} from "@/lib/server/workspace-mutate";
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
  createBooking: (input: CreateBookingInput) => Promise<boolean>;
  confirmBooking: (bookingId: string) => Promise<boolean>;
  enqueueBooking: (bookingId: string) => Promise<boolean>;
  reorderQueue: (input: ReorderQueueInput) => Promise<boolean>;
  allocateSchedule: (input: AllocateScheduleInput) => Promise<boolean>;
  releaseReservations: (bookingId: string) => Promise<boolean>;
  cancelBooking: (bookingId: string, reason?: string) => Promise<boolean>;
  markNoShow: (bookingId: string) => Promise<boolean>;
  rescheduleForRain: (input: RainRescheduleInput) => Promise<boolean>;
  createWorkOrderDraft: (bookingId: string) => Promise<boolean>;
  addOperator: (input: CreateOperatorInput) => Promise<boolean>;
  addOperatorLeave: (input: OperatorLeaveInput) => Promise<boolean>;
};

const OrchestrationContext = React.createContext<OrchestrationContextValue | null>(null);

export function OrchestrationProvider({ children }: { children: React.ReactNode }) {
  const initial = useWorkspace().orchestration;
  const router = useRouter();
  const [state, setState] = React.useState(initial);
  const [lastConflict, setLastConflict] = React.useState<string | null>(null);

  React.useEffect(() => {
    setState(initial);
  }, [initial]);

  const persist = React.useCallback(
    async (pending: Promise<ServiceResult<unknown>>, success: string) => {
      const res = await pending;
      if (!res.ok) {
        const message = res.error.message;
        if (/conflict|incompatible|unavailable/i.test(message)) setLastConflict(message);
        toast.error(message);
        return false;
      }
      setLastConflict(null);
      toast.success(success);
      router.refresh();
      return true;
    },
    [router],
  );

  const value = React.useMemo<OrchestrationContextValue>(
    () => ({
      state,
      lastConflict,
      clearConflict: () => setLastConflict(null),
      createBooking: async () => {
        toast.error("Choose a saved farmer and field. The quote is stored on that booking.");
        return false;
      },
      confirmBooking: (bookingId) => persist(confirmBookingRecord(bookingId), "Booking confirmed."),
      enqueueBooking: (bookingId) => persist(enqueueBookingRecord(bookingId), "Booking entered the queue."),
      reorderQueue: (input) => persist(reorderQueueRecord(input), "Queue position saved."),
      allocateSchedule: (input) =>
        persist(allocateScheduleRecord(input), "Machinery and operator assigned."),
      releaseReservations: (bookingId) =>
        persist(releaseReservationsRecord(bookingId), "Assignment released."),
      cancelBooking: (bookingId, reason) =>
        persist(cancelBookingRecord(bookingId, reason), "Booking cancelled."),
      markNoShow: (bookingId) =>
        persist(markNoShowRecord(bookingId), "Booking marked as no-show."),
      rescheduleForRain: (input) =>
        persist(rescheduleForRainRecord(input), "Bookings moved for weather."),
      createWorkOrderDraft: async () => {
        toast.message("Assign the booking on the schedule to open its work order.");
        return false;
      },
      addOperator: (input) => persist(addOperatorRecord(input), "Operator saved."),
      addOperatorLeave: (input) => persist(addOperatorLeaveRecord(input), "Leave saved."),
    }),
    [state, lastConflict, persist],
  );

  return <OrchestrationContext.Provider value={value}>{children}</OrchestrationContext.Provider>;
}

export function useOrchestration(): OrchestrationContextValue {
  const ctx = React.useContext(OrchestrationContext);
  if (!ctx) throw new Error("useOrchestration must be used inside OrchestrationProvider");
  return ctx;
}
