import type { ServiceResult } from "@/lib/services/interfaces";
import { listCatalogItems } from "@/lib/services/catalogue";
import { getActiveGroupRate, listCustomers, listFields } from "@/lib/services/customers";
import { getOrgContext } from "@/lib/services/org";
import { createClient } from "@/lib/supabase/server";

export type RecordedBooking = {
  id: string;
  bookingNo: string;
  status: string;
  customerName: string;
  fieldLabel: string;
  villageName: string;
  serviceName: string;
  pricingUnit: string;
  agreedRateInr: number;
  estimatedQuantity: number | null;
  createdAt: string;
};

export type BookingFormOptions = {
  customers: { id: string; displayName: string }[];
  fields: {
    id: string;
    customerId: string;
    label: string;
    areaAcres: number;
    villageId: string | null;
  }[];
  services: {
    id: string;
    name: string;
    defaultUnit: string;
    defaultRateInr: number;
  }[];
};

const PRICING_UNITS = ["hour", "acre", "day", "fixed"] as const;

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function asPricingUnit(value: string): (typeof PRICING_UNITS)[number] {
  return (PRICING_UNITS as readonly string[]).includes(value)
    ? (value as (typeof PRICING_UNITS)[number])
    : "acre";
}

export async function listRecordedBookings(): Promise<RecordedBooking[]> {
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, booking_no, status, agreed_rate_inr, estimated_quantity, pricing_unit, created_at, customers(display_name), fields(label), villages(name), service_catalog_items(name)",
    )
    .eq("organization_id", org.organizationId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((row) => {
    const customer = one(row.customers as { display_name: string } | { display_name: string }[] | null);
    const field = one(row.fields as { label: string | null } | { label: string | null }[] | null);
    const village = one(row.villages as { name: string } | { name: string }[] | null);
    const service = one(
      row.service_catalog_items as { name: string } | { name: string }[] | null,
    );
    return {
      id: String(row.id),
      bookingNo: String(row.booking_no),
      status: String(row.status),
      customerName: customer?.display_name ?? "Customer",
      fieldLabel: field?.label ?? "Field",
      villageName: village?.name ?? "",
      serviceName: service?.name ?? "Service",
      pricingUnit: String(row.pricing_unit),
      agreedRateInr: Number(row.agreed_rate_inr),
      estimatedQuantity: row.estimated_quantity == null ? null : Number(row.estimated_quantity),
      createdAt: String(row.created_at),
    };
  });
}

export async function listBookingFormOptions(): Promise<BookingFormOptions> {
  const [customers, fields, services] = await Promise.all([
    listCustomers(),
    listFields(),
    listCatalogItems(true),
  ]);
  return {
    customers: customers.map((c) => ({ id: c.id, displayName: c.displayName })),
    fields: fields.map((f) => ({
      id: f.id,
      customerId: f.customerId,
      label: f.label?.trim() || "Untitled field",
      areaAcres: f.areaAcres,
      villageId: f.villageId,
    })),
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      defaultUnit: s.defaultUnit,
      defaultRateInr: s.defaultRateInr,
    })),
  };
}

export async function createRecordedBooking(input: {
  customerId: string;
  fieldId: string;
  serviceCatalogItemId?: string;
  assetId?: string;
  estimatedQuantity: number;
  channel: "phone" | "whatsapp" | "walk_in" | "mobile";
  preferredDate?: string;
  preferredTimeWindow?: string;
  notes?: string;
}): Promise<ServiceResult<{ id: string; bookingNo: string }>> {
  if (!input.customerId || !input.fieldId || (!input.serviceCatalogItemId && !input.assetId)) {
    return {
      ok: false,
      error: { code: "VALIDATION", message: "Choose a farmer, field, and an available fleet machine." },
    };
  }
  if (!Number.isFinite(input.estimatedQuantity) || input.estimatedQuantity <= 0) {
    return { ok: false, error: { code: "VALIDATION", message: "Enter a quantity greater than zero." } };
  }

  const org = await getOrgContext();
  const fields = await listFields({ customerId: input.customerId });
  const field = fields.find((f) => f.id === input.fieldId);
  if (!field) {
    return { ok: false, error: { code: "VALIDATION", message: "That field does not belong to the selected farmer." } };
  }

  const supabase = await createClient();
  let serviceCatalogItemId: string | null = null;
  let assetId: string | null = null;
  let pricingUnit: (typeof PRICING_UNITS)[number] = "acre";
  let agreedRate = 0;

  if (input.assetId) {
    const { data: assetRow, error: assetErr } = await supabase
      .from("assets")
      .select("id, status, daily_rate_inr, mobile_list_rate_inr, mobile_pricing_unit")
      .eq("id", input.assetId)
      .eq("organization_id", org.organizationId)
      .maybeSingle();
    if (assetErr || !assetRow) {
      return { ok: false, error: { code: "NOT_FOUND", message: "Selected fleet machine was not found." } };
    }
    const asset = assetRow as {
      id: string;
      status: string;
      daily_rate_inr: number | null;
      mobile_list_rate_inr: number | null;
      mobile_pricing_unit: string | null;
    };
    if (asset.status !== "available") {
      return {
        ok: false,
        error: { code: "VALIDATION", message: `Selected fleet machine is currently ${asset.status}.` },
      };
    }
    assetId = asset.id;
    agreedRate = Number(asset.mobile_list_rate_inr ?? asset.daily_rate_inr ?? 0);
    pricingUnit = asPricingUnit(asset.mobile_pricing_unit ?? "acre");
  } else if (input.serviceCatalogItemId) {
    const rate = await getActiveGroupRate(input.customerId, input.serviceCatalogItemId);
    const catalog = await listCatalogItems();
    const item = catalog.find((c) => c.id === input.serviceCatalogItemId);
    if (!item) {
      return { ok: false, error: { code: "NOT_FOUND", message: "Service is not in the catalogue." } };
    }
    serviceCatalogItemId = item.id;
    agreedRate = rate?.rateInr ?? item.defaultRateInr;
    pricingUnit = asPricingUnit(item.defaultUnit);
  }

  const bookingNo = `DH-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const { data, error } = await supabase
    .from("bookings")
    .insert({
      organization_id: org.organizationId,
      booking_no: bookingNo,
      customer_id: input.customerId,
      field_id: field.id,
      village_id: field.villageId,
      service_catalog_item_id: serviceCatalogItemId,
      asset_id: assetId,
      status: "quoted",
      pricing_unit: pricingUnit,
      agreed_rate_inr: agreedRate,
      estimated_quantity: input.estimatedQuantity,
      preferred_date: input.preferredDate?.trim() || null,
      preferred_time_window: input.preferredTimeWindow?.trim() || null,
      source: input.channel === "mobile" ? "mobile" : "erp",
      notes: input.notes?.trim()
        ? `Channel: ${input.channel} · ${input.notes.trim()}`
        : `Channel: ${input.channel}`,
    })
    .select("id, booking_no")
    .single();

  if (error || !data) {
    return { ok: false, error: { code: "DB_ERROR", message: error?.message ?? "Could not save the booking." } };
  }

  const saved = data as { id: string; booking_no: string };
  return { ok: true, data: { id: saved.id, bookingNo: saved.booking_no } };
}
