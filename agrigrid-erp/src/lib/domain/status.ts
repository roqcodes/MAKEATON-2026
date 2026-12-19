export const operationalStatuses = [
  "draft",
  "pending",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "overdue",
  "disputed",
] as const;

export type OperationalStatus = (typeof operationalStatuses)[number];

export const bookingStatuses = [
  "enquiry",
  "quoted",
  "confirmed",
  "queued",
  "scheduled",
  "in_service",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type BookingStatus = (typeof bookingStatuses)[number];