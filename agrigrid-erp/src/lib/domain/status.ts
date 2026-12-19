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

export const enquiryStatuses = [
  "open",
  "qualified",
  "converted",
  "lost",
  "spam",
] as const;

export type EnquiryStatus = (typeof enquiryStatuses)[number];

export function enquiryStatusToOperational(status: EnquiryStatus): OperationalStatus {
  switch (status) {
    case "open":
    case "qualified":
      return "pending";
    case "converted":
      return "completed";
    case "lost":
    case "spam":
      return "cancelled";
    default:
      return "pending";
  }
}