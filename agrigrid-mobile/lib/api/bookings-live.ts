import { organizationId, useLiveBackend } from "@/constants/app-config";
import { enrichBooking, type FarmerBooking, type NewBookingInput } from "@/lib/booking-types";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

type BookingRow = {
  id: string;
  booking_no: string;
  status: string;
  agreed_rate_inr: number;
  estimated_quantity: number | null;
  scheduled_start: string | null;
  preferred_date: string | null;
  preferred_time_window: string | null;
  gate_note: string | null;
  notes: string | null;
  service_catalog_item_id: string;
  field_id: string | null;
};

const statusMap: Record<string, FarmerBooking["status"]> = {
  draft: "pending",
  quoted: "pending",
  confirmed: "confirmed",
  queued: "confirmed",
  scheduled: "confirmed",
  in_service: "in_progress",
  completed: "completed",
  cancelled: "cancelled",
  no_show: "cancelled",
};

const bookingSelect =
  "id, booking_no, status, agreed_rate_inr, estimated_quantity, scheduled_start, preferred_date, preferred_time_window, gate_note, notes, service_catalog_item_id, asset_id, field_id, service_catalog_items(name), assets(name), fields(label)";

function mapBookingRow(row: unknown): FarmerBooking {
  const r = row as BookingRow & {
    service_catalog_items?: { name: string } | { name: string }[] | null;
    assets?: { name: string } | { name: string }[] | null;
    fields?: { label: string } | { label: string }[] | null;
  };
  const serviceName = Array.isArray(r.service_catalog_items)
    ? r.service_catalog_items[0]?.name
    : r.service_catalog_items?.name;
  const assetName = Array.isArray(r.assets) ? r.assets[0]?.name : r.assets?.name;
  const fieldLabelJoined = Array.isArray(r.fields) ? r.fields[0]?.label : r.fields?.label;
  const title = assetName ?? serviceName ?? "Booking";
  const fieldLabel = fieldLabelJoined ?? undefined;
  const status = statusMap[r.status] ?? "pending";
  const total =
    r.estimated_quantity != null
      ? Number(r.agreed_rate_inr) * Number(r.estimated_quantity)
      : Number(r.agreed_rate_inr);
  let dateLabel = "Awaiting schedule";
  if (r.scheduled_start) {
    dateLabel = new Date(r.scheduled_start).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } else if (r.preferred_date) {
    const d = new Date(r.preferred_date);
    dateLabel = `${d.toLocaleDateString("en-IN", { dateStyle: "medium" })}${r.preferred_time_window ? ` · ${r.preferred_time_window}` : ""}`;
  }
  const logLines: string[] = [];
  if (r.gate_note) logLines.push(`Gate note: ${r.gate_note}`);
  if (r.notes) logLines.push(r.notes);

  return enrichBooking({
    id: r.id,
    title,
    status,
    dateLabel,
    scheduleShort: dateLabel,
    totalInr: Math.round(total),
    fieldLabel,
    bookingRef: r.booking_no,
    logLines: logLines.length ? logLines : undefined,
    paymentStatus: status === "completed" ? "balance_due" : "awaiting_confirm",
  });
}

export async function fetchLiveBookings(customerId: string): Promise<{
  bookings: FarmerBooking[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { bookings: [] };

  const { data, error } = await supabase
    .from("bookings")
    .select(bookingSelect)
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) {
    return { bookings: [], error: humanizeSupabaseError(error.message) };
  }

  return { bookings: (data ?? []).map(mapBookingRow) };
}

export async function fetchLiveBookingById(bookingId: string): Promise<{
  booking?: FarmerBooking;
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };
  const { data, error } = await supabase
    .from("bookings")
    .select(bookingSelect)
    .eq("id", bookingId)
    .maybeSingle();
  if (error) return { error: humanizeSupabaseError(error.message) };
  if (!data) return { error: "Booking not found" };
  return { booking: mapBookingRow(data) };
}

export async function requestBookingViaRpc(params: {
  customerId: string;
  serviceCatalogItemId?: string;
  assetId?: string;
  fieldId?: string;
  pricingUnit: string;
  agreedRateInr: number;
  estimatedQuantity?: number;
  preferredDate?: string;
  preferredTimeWindow?: string;
  gateNote?: string;
  notes?: string;
  source?: string;
  idempotencyKey: string;
}): Promise<{ bookingId?: string; error?: string }> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };

  if (!params.serviceCatalogItemId && !params.assetId) {
    return { error: "Select equipment to book" };
  }

  const { data, error } = await supabase.rpc("request_booking", {
    p_customer_id: params.customerId,
    p_service_catalog_item_id: params.serviceCatalogItemId ?? null,
    p_asset_id: params.assetId ?? null,
    p_field_id: params.fieldId ?? null,
    p_pricing_unit: params.pricingUnit,
    p_agreed_rate_inr: params.agreedRateInr,
    p_estimated_quantity: params.estimatedQuantity ?? null,
    p_preferred_date: params.preferredDate ?? null,
    p_preferred_time_window: params.preferredTimeWindow ?? null,
    p_gate_note: params.gateNote ?? null,
    p_notes: params.notes ?? null,
    p_source: params.source ?? "mobile",
    p_idempotency_key: params.idempotencyKey,
  });

  if (error) return { error: humanizeSupabaseError(error.message) };
  return { bookingId: data as string };
}

export async function requestToolRentalViaRpc(params: {
  customerId: string;
  assetId: string;
  days?: number;
  pickupDate?: string;
}): Promise<{ rentalId?: string; error?: string }> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };

  const { data, error } = await supabase.rpc("request_tool_rental", {
    p_customer_id: params.customerId,
    p_asset_id: params.assetId,
    p_days: Math.max(params.days ?? 1, 1),
    p_pickup_date: params.pickupDate ?? null,
  });

  if (error) return { error: humanizeSupabaseError(error.message) };
  return { rentalId: data as string };
}

export async function cancelBooking(bookingId: string, reason = "Cancelled by farmer"): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
    p_reason: reason,
  });
  if (error) return { error: humanizeSupabaseError(error.message) };
  return {};
}

/** @deprecated use requestBookingViaRpc */
export async function createLiveBookingRequest(params: {
  customerId: string;
  serviceCatalogItemId: string;
  fieldId?: string;
  pricingUnit: string;
  agreedRateInr: number;
  estimatedQuantity?: number;
  notes?: string;
  idempotencyKey: string;
}): Promise<{ bookingId?: string; error?: string }> {
  return requestBookingViaRpc({
    ...params,
    gateNote: undefined,
    preferredDate: undefined,
    preferredTimeWindow: undefined,
  });
}

export function mapLocalBookingToInput(
  input: NewBookingInput,
  equipmentId?: string,
): NewBookingInput & { erpServiceId?: string } {
  return { ...input, erpServiceId: equipmentId };
}