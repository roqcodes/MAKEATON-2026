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

const toolStatusMap: Record<string, FarmerBooking["status"]> = {
  reserved: "pending",
  checked_out: "in_progress",
  overdue: "in_progress",
  returned: "completed",
  lost: "cancelled",
  cancelled: "cancelled",
};

function mapToolRentalRow(row: unknown): FarmerBooking {
  const r = row as {
    id: string;
    status: string;
    daily_rate_inr: number;
    deposit_inr: number;
    checked_out_at: string | null;
    due_back_at: string | null;
    returned_at: string | null;
    late_fee_inr: number | null;
    assets?: { name: string } | { name: string }[] | null;
  };
  const assetName = Array.isArray(r.assets) ? r.assets[0]?.name : r.assets?.name;
  const startMs = r.checked_out_at ? new Date(r.checked_out_at).getTime() : Date.now();
  const endMs = r.due_back_at ? new Date(r.due_back_at).getTime() : startMs;
  const days = Math.max(1, Math.round(Math.max(0, endMs - startMs) / (24 * 60 * 60 * 1000)));
  const total = Math.round(days * Number(r.daily_rate_inr ?? 0));
  const status = toolStatusMap[r.status] ?? "pending";
  const dateLabel = r.checked_out_at
    ? new Date(r.checked_out_at).toLocaleDateString("en-IN", { dateStyle: "medium" })
    : "Awaiting pickup";
  const logLines = [
    `Tool rental · ${r.status.replace("_", " ")}`,
    `Deposit: ₹${Number(r.deposit_inr ?? 0).toLocaleString("en-IN")}`,
  ];
  if (r.due_back_at) {
    logLines.push(
      `Due back: ${new Date(r.due_back_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}`,
    );
  }
  if (Number(r.late_fee_inr ?? 0) > 0) {
    logLines.push(`Late fee: ₹${Number(r.late_fee_inr).toLocaleString("en-IN")}`);
  }
  return enrichBooking({
    id: r.id,
    title: assetName ? `${assetName} (Tool)` : "Tool rental",
    status,
    dateLabel,
    scheduleShort: dateLabel,
    totalInr: total,
    bookingRef: `TR-${r.id.slice(0, 6).toUpperCase()}`,
    logLines,
    paymentStatus: status === "completed" ? "balance_due" : "awaiting_confirm",
  });
}

export async function fetchLiveBookings(customerId: string): Promise<{
  bookings: FarmerBooking[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { bookings: [] };

  const [bookingsRes, rentalsRes] = await Promise.all([
    supabase
      .from("bookings")
      .select(bookingSelect)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false }),
    supabase
      .from("tool_rentals")
      .select(
        "id, status, daily_rate_inr, deposit_inr, checked_out_at, due_back_at, returned_at, late_fee_inr, assets(name)",
      )
      .eq("customer_id", customerId)
      .order("checked_out_at", { ascending: false }),
  ]);

  if (bookingsRes.error) {
    return { bookings: [], error: humanizeSupabaseError(bookingsRes.error.message) };
  }

  const mappedBookings = (bookingsRes.data ?? []).map(mapBookingRow);
  const mappedRentals = rentalsRes.error ? [] : (rentalsRes.data ?? []).map(mapToolRentalRow);

  return { bookings: [...mappedBookings, ...mappedRentals] };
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
  if (data) return { booking: mapBookingRow(data) };

  const { data: rental, error: rentalErr } = await supabase
    .from("tool_rentals")
    .select(
      "id, status, daily_rate_inr, deposit_inr, checked_out_at, due_back_at, returned_at, late_fee_inr, assets(name)",
    )
    .eq("id", bookingId)
    .maybeSingle();
  if (rentalErr) return { error: humanizeSupabaseError(rentalErr.message) };
  if (!rental) return { error: "Booking not found" };
  return { booking: mapToolRentalRow(rental) };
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

export async function cancelToolRental(rentalId: string): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { error } = await supabase.rpc("cancel_tool_rental", {
    p_rental_id: rentalId,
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