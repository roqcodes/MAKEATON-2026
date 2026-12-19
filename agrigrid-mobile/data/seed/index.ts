/** Legacy re-exports — production data lives in Supabase. */

export { seedIds } from "./ids";
export * from "./catalog";
export { seedBookings } from "./bookings";
export type { FarmerInvoice, InvoiceStatus } from "./invoices";
export const seedInvoices: import("@/lib/types/invoice").FarmerInvoice[] = [];
export { seedFields, seedSeasons } from "./fields";
export { seedPackages, getPackage, type SeasonalPackage, type PackageBookingPayload } from "./packages";
export { soybeanKharifStages, type CropStage, type StageStatus } from "./lifecycle";

export const seedFarmers = {} as const;