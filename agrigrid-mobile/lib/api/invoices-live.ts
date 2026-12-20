import { useLiveBackend } from "@/constants/app-config";
import type { FarmerInvoice, InvoiceStatus } from "@/lib/types/invoice";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

type InvoiceRow = {
  id: string;
  invoice_no: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  total_inr: number;
  booking_id: string | null;
};

function formatDateLabel(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function mapStatus(row: InvoiceRow): InvoiceStatus {
  if (row.status === "paid") return "paid";
  if (row.status === "draft") return "draft";
  if (row.due_date) {
    const due = new Date(row.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (due < today && row.status !== "paid" && row.status !== "void" && row.status !== "written_off") {
      return "overdue";
    }
  }
  if (row.status === "issued" || row.status === "partially_paid") return "sent";
  return "sent";
}

export type InvoicesResult = {
  invoices: FarmerInvoice[];
  source: "live" | "seed";
  error?: string;
};

export async function fetchLiveInvoices(customerId: string): Promise<InvoicesResult> {
  if (!useLiveBackend || !supabase) {
    return { invoices: [], source: "live", error: "Supabase is not configured" };
  }

  const { data, error } = await supabase
    .from("invoices")
    .select("id, invoice_no, status, issue_date, due_date, total_inr, booking_id")
    .eq("customer_id", customerId)
    .not("status", "in", "(void,written_off)")
    .order("issue_date", { ascending: false });

  if (error) {
    return { invoices: [], source: "live", error: humanizeSupabaseError(error.message) };
  }

  if (!data?.length) {
    return { invoices: [], source: "live" };
  }

  const ids = data.map((r) => r.id);
  const { data: items } = await supabase
    .from("invoice_items")
    .select("invoice_id, description, line_total_inr")
    .in("invoice_id", ids);

  const itemsByInvoice = new Map<string, { label: string; amountInr: number }[]>();
  for (const line of items ?? []) {
    const list = itemsByInvoice.get(line.invoice_id) ?? [];
    list.push({
      label: line.description as string,
      amountInr: Number(line.line_total_inr),
    });
    itemsByInvoice.set(line.invoice_id, list);
  }

  const invoices: FarmerInvoice[] = data.map((raw) => {
    const row = raw as InvoiceRow;
    const lineItems = itemsByInvoice.get(row.id) ?? [
      {
        label: "Invoice total",
        amountInr: Number(row.total_inr),
      },
    ];
    const status = mapStatus(row);
    return {
      id: row.id,
      bookingId: row.booking_id ?? "",
      number: row.invoice_no,
      title: lineItems[0]?.label ?? row.invoice_no,
      amountInr: Number(row.total_inr),
      dueDateLabel: formatDateLabel(row.due_date),
      issuedLabel: formatDateLabel(row.issue_date),
      status,
      lineItems,
      pdfPlaceholderNote: "Signed PDF will appear when finance issues the document.",
    };
  });

  return { invoices, source: "live" };
}

export function findInvoiceForBooking(
  invoices: FarmerInvoice[],
  bookingId: string,
): FarmerInvoice | undefined {
  return invoices.find((i) => i.bookingId === bookingId);
}