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
  cancelled: "pending",
  no_show: "pending",
};

export async function fetchLiveBookings(customerId: string): Promise<{
  bookings: FarmerBooking[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { bookings: [] };

  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, booking_no, status, agreed_rate_inr, estimated_quantity, scheduled_start, notes, service_catalog_item_id, field_id, service_catalog_items(name), fields(label)",
    )
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) {
    return { bookings: [], error: humanizeSupabaseError(error.message) };
  }

  const bookings = (data ?? []).map((row) => {
    const r = row as unknown as BookingRow & {
      service_catalog_items?: { name: string } | { name: string }[] | null;
      fields?: { label: string } | { label: string }[] | null;
    };
    const serviceName = Array.isArray(r.service_catalog_items)
      ? r.service_catalog_items[0]?.name
      : r.service_catalog_items?.name;
    const fieldLabelJoined = Array.isArray(r.fields)
      ? r.fields[0]?.label
      : r.fields?.label;
    const title = serviceName ?? "Booking";
    const fieldLabel = fieldLabelJoined ?? undefined;
    const status = statusMap[r.status] ?? "pending";
    const total =
      r.estimated_quantity != null
        ? Number(r.agreed_rate_inr) * Number(r.estimated_quantity)
        : Number(r.agreed_rate_inr);
    const dateLabel = r.scheduled_start
      ? new Date(r.scheduled_start).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Awaiting schedule";

    return enrichBooking({
      id: r.id,
      title,
      status,
      dateLabel,
      scheduleShort: dateLabel,
      totalInr: Math.round(total),
      fieldLabel,
      bookingRef: r.booking_no,
      paymentStatus: status === "completed" ? "balance_due" : "awaiting_confirm",
    });
  });

  return { bookings };
}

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
  if (!useLiveBackend || !supabase) {
    return { error: "Live backend disabled" };
  }

  const bookingNo = `M${Date.now().toString(36).toUpperCase()}`;

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      organization_id: organizationId,
      booking_no: bookingNo,
      customer_id: params.customerId,
      field_id: params.fieldId ?? null,
      service_catalog_item_id: params.serviceCatalogItemId,
      status: "draft",
      pricing_unit: params.pricingUnit,
      agreed_rate_inr: params.agreedRateInr,
      estimated_quantity: params.estimatedQuantity ?? null,
      notes: params.notes ?? null,
      client_idempotency_key: params.idempotencyKey,
    })
    .select("id")
    .single();

  if (error) {
    return { error: humanizeSupabaseError(error.message) };
  }

  return { bookingId: data.id as string };
}

export function mapLocalBookingToInput(
  input: NewBookingInput,
  equipmentId?: string,
): NewBookingInput & { erpServiceId?: string } {
  return { ...input, erpServiceId: equipmentId };
}