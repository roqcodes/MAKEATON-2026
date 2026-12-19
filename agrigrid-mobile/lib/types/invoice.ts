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