import { getPhase01DemoState, newDemoId } from "@/lib/dev/phase01-store";
import type { ServiceRequest } from "@/lib/domain/customers/types";
import type { CommunicationRecord, Enquiry, EnquiryChannel } from "@/lib/domain/enquiries/types";
import { isDemoMode } from "@/lib/data/runtime";
import type { ServiceResult } from "@/lib/services/interfaces";
import { getActiveGroupRate, getCustomerById, matchCustomerByPhone } from "@/lib/services/customers";
import { getOrgContext } from "@/lib/services/org";
import { createClient } from "@/lib/supabase/server";

export type CreateEnquiryInput = {
  channel: EnquiryChannel;
  phone?: string | null;
  customerId?: string | null;
  villageId?: string | null;
  requestedService?: string | null;
  preferredDate?: string | null;
  notes?: string | null;
};

export type AddCommunicationInput = {
  enquiryId: string;
  channel: EnquiryChannel;
  direction: "inbound" | "outbound";
  body: string;
  locale?: string;
};

export type ConvertToServiceRequestInput = {
  enquiryId: string;
  customerId: string;
  serviceCatalogItemId: string;
  fieldId?: string | null;
  estimatedQuantity?: number | null;
  preferredDate?: string | null;
};

export async function listEnquiries(): Promise<Enquiry[]> {
  if (isDemoMode()) {
    return [...getPhase01DemoState().enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data } = await supabase
    .from("enquiries")
    .select("*")
    .eq("organization_id", org.organizationId)
    .order("created_at", { ascending: false });
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapEnquiryRow);
}

export async function getEnquiryById(id: string): Promise<Enquiry | null> {
  if (isDemoMode()) {
    return getPhase01DemoState().enquiries.find((e) => e.id === id) ?? null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("enquiries").select("*").eq("id", id).maybeSingle();
  return data ? mapEnquiryRow(data as Record<string, unknown>) : null;
}

export async function listCommunicationRecords(enquiryId: string): Promise<CommunicationRecord[]> {
  if (isDemoMode()) {
    return getPhase01DemoState().communications
      .filter((c) => c.enquiryId === enquiryId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("communication_records")
    .select("*")
    .eq("enquiry_id", enquiryId)
    .order("created_at", { ascending: false });
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapCommRow);
}

export async function createEnquiry(input: CreateEnquiryInput): Promise<ServiceResult<Enquiry>> {
  const org = await getOrgContext();
  const now = new Date().toISOString();
  const missedCallAt = input.channel === "missed_call" ? now : null;

  let customerId = input.customerId ?? null;
  if (!customerId && input.phone) {
    const { matches } = await matchCustomerByPhone(input.phone);
    if (matches.length === 1) customerId = matches[0]!.id;
  }

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    const created: Enquiry = {
      id: newDemoId("e"),
      organizationId: org.organizationId,
      channel: input.channel,
      status: "open",
      customerId,
      phone: input.phone ?? null,
      villageId: input.villageId ?? null,
      requestedService: input.requestedService ?? null,
      preferredDate: input.preferredDate ?? null,
      notes: input.notes ?? null,
      missedCallAt,
      createdAt: now,
      updatedAt: now,
    };
    state.enquiries.unshift(created);
    return { ok: true, data: created };
  }

  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    channel: input.channel,
    status: "open" as const,
    customer_id: customerId,
    phone: input.phone ?? null,
    village_id: input.villageId ?? null,
    requested_service: input.requestedService ?? null,
    preferred_date: input.preferredDate ?? null,
    notes: input.notes ?? null,
    missed_call_at: missedCallAt,
  };
  const { data, error } = await supabase.from("enquiries").insert(row).select().single();
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  return { ok: true, data: mapEnquiryRow(data as Record<string, unknown>) };
}

export async function addCommunicationRecord(
  input: AddCommunicationInput,
): Promise<ServiceResult<CommunicationRecord>> {
  const org = await getOrgContext();
  const now = new Date().toISOString();

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    const created: CommunicationRecord = {
      id: newDemoId("cr"),
      organizationId: org.organizationId,
      enquiryId: input.enquiryId,
      bookingId: null,
      channel: input.channel,
      direction: input.direction,
      body: input.body,
      locale: input.locale ?? "hi",
      deliveryStatus: "logged",
      createdAt: now,
    };
    state.communications.push(created);
    const enquiry = state.enquiries.find((e) => e.id === input.enquiryId);
    if (enquiry && enquiry.status === "open") {
      enquiry.status = "qualified";
      enquiry.updatedAt = now;
    }
    return { ok: true, data: created };
  }

  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    enquiry_id: input.enquiryId,
    channel: input.channel,
    direction: input.direction,
    body: input.body,
    locale: input.locale ?? "hi",
    delivery_status: "logged",
  };
  const { data, error } = await supabase.from("communication_records").insert(row).select().single();
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  return { ok: true, data: mapCommRow(data as Record<string, unknown>) };
}

export async function convertToServiceRequest(
  input: ConvertToServiceRequestInput,
): Promise<ServiceResult<ServiceRequest>> {
  const org = await getOrgContext();
  const now = new Date().toISOString();
  const enquiry = await getEnquiryById(input.enquiryId);
  if (!enquiry) return { ok: false, error: { code: "NOT_FOUND", message: "Enquiry not found" } };
  if (enquiry.status === "converted") {
    return { ok: false, error: { code: "ALREADY_CONVERTED", message: "Enquiry already converted" } };
  }

  const customer = await getCustomerById(input.customerId);
  if (!customer) return { ok: false, error: { code: "NOT_FOUND", message: "Customer not found" } };

  if (!input.fieldId && (input.estimatedQuantity == null || input.estimatedQuantity <= 0)) {
    return {
      ok: false,
      error: { code: "VALIDATION", message: "Select a field or enter estimated acreage" },
    };
  }

  const rate = await getActiveGroupRate(input.customerId, input.serviceCatalogItemId);

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    state.bookingCounter += 1;
    const serviceRequest: ServiceRequest = {
      id: newDemoId("sr"),
      organizationId: org.organizationId,
      enquiryId: input.enquiryId,
      customerId: input.customerId,
      serviceCatalogItemId: input.serviceCatalogItemId,
      fieldId: input.fieldId ?? null,
      estimatedQuantity: input.estimatedQuantity ?? null,
      preferredDate: input.preferredDate ?? enquiry.preferredDate,
      status: "draft",
      createdAt: now,
    };
    state.serviceRequests.push(serviceRequest);
    const enq = state.enquiries.find((e) => e.id === input.enquiryId);
    if (enq) {
      enq.status = "converted";
      enq.updatedAt = now;
      enq.customerId = input.customerId;
    }
    void rate;
    return { ok: true, data: serviceRequest };
  }

  const supabase = await createClient();
  const bookingNo = `DH-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const { data: catalog } = await supabase
    .from("service_catalog_items")
    .select("default_unit")
    .eq("id", input.serviceCatalogItemId)
    .maybeSingle();

  const agreedRate = rate?.rateInr ?? 0;
  const unit = (catalog as { default_unit?: string } | null)?.default_unit ?? "acre";

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .insert({
      organization_id: org.organizationId,
      booking_no: bookingNo,
      customer_id: input.customerId,
      field_id: input.fieldId ?? null,
      service_catalog_item_id: input.serviceCatalogItemId,
      status: "draft",
      pricing_unit: unit,
      agreed_rate_inr: agreedRate,
      estimated_quantity: input.estimatedQuantity ?? null,
      enquiry_id: input.enquiryId,
      notes: null,
    })
    .select("id")
    .single();

  if (bookingError || !booking) {
    return { ok: false, error: { code: "DB_ERROR", message: bookingError?.message ?? "Booking failed" } };
  }

  await supabase
    .from("enquiries")
    .update({ status: "converted", customer_id: input.customerId })
    .eq("id", input.enquiryId);

  return {
    ok: true,
    data: {
      id: String((booking as { id: string }).id),
      organizationId: org.organizationId,
      enquiryId: input.enquiryId,
      customerId: input.customerId,
      serviceCatalogItemId: input.serviceCatalogItemId,
      fieldId: input.fieldId ?? null,
      estimatedQuantity: input.estimatedQuantity ?? null,
      preferredDate: input.preferredDate ?? enquiry.preferredDate,
      status: "draft",
      createdAt: now,
    },
  };
}

function mapEnquiryRow(row: Record<string, unknown>): Enquiry {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    channel: row.channel as Enquiry["channel"],
    status: row.status as Enquiry["status"],
    customerId: (row.customer_id as string) ?? null,
    phone: (row.phone as string) ?? null,
    villageId: (row.village_id as string) ?? null,
    requestedService: (row.requested_service as string) ?? null,
    preferredDate: row.preferred_date != null ? String(row.preferred_date) : null,
    notes: (row.notes as string) ?? null,
    missedCallAt: row.missed_call_at != null ? String(row.missed_call_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCommRow(row: Record<string, unknown>): CommunicationRecord {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    enquiryId: (row.enquiry_id as string) ?? null,
    bookingId: (row.booking_id as string) ?? null,
    channel: row.channel as CommunicationRecord["channel"],
    direction: row.direction as CommunicationRecord["direction"],
    body: (row.body as string) ?? null,
    locale: String(row.locale ?? "hi"),
    deliveryStatus: (row.delivery_status as string) ?? null,
    createdAt: String(row.created_at),
  };
}