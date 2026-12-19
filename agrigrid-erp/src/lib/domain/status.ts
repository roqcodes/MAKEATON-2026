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

export const assetStatuses = [
  "available",
  "allocated",
  "in_service",
  "maintenance",
  "breakdown",
  "retired",
] as const;

export type AssetStatus = (typeof assetStatuses)[number];

export const machineCategories = ["tractor", "combine", "straw_reaper"] as const;
export type MachineCategory = (typeof machineCategories)[number];

export const toolRentalStatuses = [
  "reserved",
  "checked_out",
  "returned",
  "overdue",
  "lost",
  "cancelled",
] as const;

export type ToolRentalStatus = (typeof toolRentalStatuses)[number];

export const conditionGrades = [
  "excellent",
  "good",
  "fair",
  "damaged",
  "unusable",
] as const;

export type ConditionGrade = (typeof conditionGrades)[number];

export const breakdownSeverities = ["low", "medium", "high", "critical"] as const;
export type BreakdownSeverity = (typeof breakdownSeverities)[number];

export const breakdownStatuses = ["open", "in_repair", "resolved"] as const;
export type BreakdownStatus = (typeof breakdownStatuses)[number];

export const damageCodes = [
  { code: "HOSE_LEAK", label: "Hose / seal leakage", defaultFeeInr: 350 },
  { code: "NOZZLE_BROKEN", label: "Nozzle broken", defaultFeeInr: 200 },
  { code: "BATTERY_WEAK", label: "Battery / charger damage", defaultFeeInr: 800 },
  { code: "CASING_CRACK", label: "Body / tank cracked", defaultFeeInr: 1200 },
  { code: "MISSING_ACCESSORY", label: "Missing lance / coupling", defaultFeeInr: 450 },
  { code: "LATE_RETURN", label: "Late return penalty", defaultFeeInr: 300 },
] as const;

export type DamageCode = (typeof damageCodes)[number]["code"];
