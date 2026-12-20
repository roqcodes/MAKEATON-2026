export type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";

export type TimelineStepKey =
  | "booking_confirmed"
  | "driver_en_route"
  | "work_on_field"
  | "done_and_payment";

export type TimelineStepState = "done" | "current" | "upcoming";

export type BookingTimelineStep = {
  key: TimelineStepKey;
  state: TimelineStepState;
};

export type PaymentStatus =
  | "none"
  | "awaiting_confirm"
  | "deposit_due"
  | "balance_due"
  | "overdue"
  | "paid";

export type FarmerBooking = {
  id: string;
  title: string;
  status: BookingStatus;
  dateLabel: string;
  scheduleShort?: string;
  totalInr: number;
  fieldLabel?: string;
  driverName?: string;
  driverPhone?: string;
  liveStatusLabel?: string;
  timeline: BookingTimelineStep[];
  bookingRef?: string;
  logLines?: string[];
  paymentStatus: PaymentStatus;
  invoiceId?: string;
};

export type NewBookingInput = {
  title: string;
  status?: BookingStatus;
  dateLabel: string;
  scheduleShort?: string;
  totalInr: number;
  fieldLabel?: string;
  driverName?: string;
  paymentStatus?: PaymentStatus;
};

export const TIMELINE_ORDER: TimelineStepKey[] = [
  "booking_confirmed",
  "driver_en_route",
  "work_on_field",
  "done_and_payment",
];

export function buildTimeline(activeIndex: number): BookingTimelineStep[] {
  return TIMELINE_ORDER.map((key, index) => {
    let state: TimelineStepState = "upcoming";
    if (index < activeIndex) state = "done";
    else if (index === activeIndex) state = "current";
    return { key, state };
  });
}

export function defaultTimelineForStatus(status: BookingStatus): BookingTimelineStep[] {
  switch (status) {
    case "pending":
      return buildTimeline(0).map((s, i) =>
        i === 0 ? { ...s, state: "current" as const } : { ...s, state: "upcoming" as const },
      );
    case "confirmed":
      return buildTimeline(1);
    case "in_progress":
      return buildTimeline(2);
    case "completed":
      return buildTimeline(3).map((s) => ({ ...s, state: "done" as const }));
    default:
      return buildTimeline(0);
  }
}

export function enrichBooking(booking: Partial<FarmerBooking> & Pick<FarmerBooking, "id" | "title" | "dateLabel" | "totalInr">): FarmerBooking {
  const status = (booking.status ?? "pending") as BookingStatus;
  return {
    id: booking.id,
    title: booking.title,
    status,
    dateLabel: booking.dateLabel,
    scheduleShort: booking.scheduleShort ?? booking.dateLabel.split("·")[0]?.trim(),
    totalInr: booking.totalInr,
    fieldLabel: booking.fieldLabel,
    driverName: booking.driverName,
    driverPhone: booking.driverPhone,
    liveStatusLabel: booking.liveStatusLabel,
    timeline: booking.timeline?.length ? booking.timeline : defaultTimelineForStatus(status),
    bookingRef: booking.bookingRef ?? `AG-${booking.id.slice(-4).toUpperCase()}`,
    logLines: booking.logLines,
    paymentStatus: booking.paymentStatus ?? (status === "pending" ? "awaiting_confirm" : "deposit_due"),
    invoiceId: booking.invoiceId,
  };
}