/** Static seed aligned with `agrigrid-erp/supabase/seed.sql` — not ad-hoc mock data. */

export { seedIds } from "./ids";
export * from "./catalog";
export { seedBookings } from "./bookings";
export { seedInvoices, type FarmerInvoice, type InvoiceStatus } from "./invoices";
export { seedFields, seedSeasons } from "./fields";
export { seedPackages, getPackage, type SeasonalPackage, type PackageBookingPayload } from "./packages";
export { soybeanKharifStages, type CropStage, type StageStatus } from "./lifecycle";

export const seedFarmers = {
  rajeshPatidar: {
    customerId: "f1000001-0000-4000-8000-000000000001",
    displayName: "राजेश पटीदार",
    displayNameEn: "Rajesh Patidar",
    village: "Bilawali",
    phone: "9826012345",
  },
} as const;