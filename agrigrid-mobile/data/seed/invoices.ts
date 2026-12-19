import { seedIds } from "./ids";

export type InvoiceStatus = "draft" | "sent" | "overdue" | "paid";

export type FarmerInvoice = {
  id: string;
  bookingId: string;
  number: string;
  title: string;
  amountInr: number;
  dueDateLabel: string;
  issuedLabel: string;
  status: InvoiceStatus;
  lineItems: { label: string; amountInr: number }[];
  pdfPlaceholderNote: string;
};

export const seedInvoices: FarmerInvoice[] = [
  {
    id: seedIds.invoices.rotavation,
    bookingId: seedIds.bookings.rotavatorConfirmed,
    number: "INV-2026-0142",
    title: "Tractor + Rotavator — Bicholi Plot",
    amountInr: 5950,
    dueDateLabel: "25 Jun 2026",
    issuedLabel: "20 Jun 2026",
    status: "sent",
    lineItems: [
      { label: "Tractor + Rotavator (6.5 hrs)", amountInr: 5200 },
      { label: "Fuel surcharge", amountInr: 450 },
      { label: "Village group discount", amountInr: -300 },
    ],
    pdfPlaceholderNote: "ERP will attach signed PDF when finance module is live.",
  },
  {
    id: seedIds.invoices.sprayerOverdue,
    bookingId: seedIds.bookings.strawPending,
    number: "INV-2026-0098",
    title: "Small Tools — Kharif spray",
    amountInr: 2200,
    dueDateLabel: "10 Jun 2026",
    issuedLabel: "1 Jun 2026",
    status: "overdue",
    lineItems: [
      { label: "Battery sprayer (4 days)", amountInr: 2400 },
      { label: "Village group discount", amountInr: -200 },
    ],
    pdfPlaceholderNote: "Download link will appear after payment reconciliation.",
  },
];