import type { FarmerBooking } from "@/lib/booking-types";
import { buildTimeline } from "@/lib/booking-types";
import { seedIds } from "./ids";

/** Mirrors ERP bookings for Rajesh Patidar — `supabase/seed.sql`. */
export const seedBookings: FarmerBooking[] = [
  {
    id: seedIds.bookings.rotavatorConfirmed,
    title: "Tractor + Rotavator",
    status: "confirmed",
    dateLabel: "Tomorrow · 8:00 AM",
    scheduleShort: "20 Jun, 7 AM",
    totalInr: 5950,
    fieldLabel: "Bicholi Plot",
    driverName: "Ramesh Yadav",
    driverPhone: "+919876543210",
    liveStatusLabel: "On the way · 2 km away",
    timeline: buildTimeline(1),
    bookingRef: "AG-4821",
    logLines: [
      "Submitted: 19 Jun, 4:10 PM",
      "Confirmed: 4:28 PM",
      "Final meter charge calculated on work completion",
    ],
    paymentStatus: "deposit_due",
    invoiceId: seedIds.invoices.rotavation,
  },
  {
    id: seedIds.bookings.strawPending,
    title: "Straw Reaper",
    status: "pending",
    dateLabel: "Awaiting confirm",
    scheduleShort: "TBD",
    totalInr: 0,
    fieldLabel: "North Field",
    timeline: buildTimeline(0),
    bookingRef: "AG-5102",
    logLines: ["Request received · yard will assign driver"],
    paymentStatus: "awaiting_confirm",
  },
];