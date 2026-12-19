import { getPhase01DemoState, newDemoId } from "@/lib/dev/phase01-store";
import type { Customer, Field, Village, FarmerGroup, PricingAgreement } from "@/lib/domain/customers/types";
import { isDemoMode } from "@/lib/data/runtime";
import type { ServiceResult } from "@/lib/services/interfaces";
import { getOrgContext } from "@/lib/services/org";
import { bighaToAcres } from "@/lib/validation/common";
import { createClient } from "@/lib/supabase/server";

export type CustomerListFilters = {
  search?: string;
  villageId?: string;
  kind?: Customer["kind"];
  hasBalance?: boolean;
};

export type UpsertCustomerInput = {
  id?: string;
  kind: Customer["kind"];
  displayName: string;
  phone: string;
  whatsappPhone?: string | null;
  villageId?: string | null;
  farmerGroupId?: string | null;
  languagePreference: Customer["languagePreference"];
  notes?: string | null;
};

export type UpsertFieldInput = {
  id?: string;
  customerId: string;
  villageId?: string | null;
  label?: string | null;
  bigha?: number | null;
  areaAcres?: number | null;
  cropSeason?: string | null;
};

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export async function listVillages(): Promise<Village[]> {
  if (isDemoMode()) {
    return getPhase01DemoState().villages;
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("villages")
    .select("*")
    .eq("organization_id", org.organizationId)
    .order("name");
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map(mapVillageRow);
}

export async function listFarmerGroups(): Promise<FarmerGroup[]> {
  if (isDemoMode()) {
    return getPhase01DemoState().farmerGroups;
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data } = await supabase.from("farmer_groups").select("*").eq("organization_id", org.organizationId);
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapGroupRow);
}

export async function listPricingAgreements(): Promise<PricingAgreement[]> {
  if (isDemoMode()) {
    return getPhase01DemoState().pricingAgreements;
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data } = await supabase
    .from("pricing_agreements")
    .select("*")
    .eq("organization_id", org.organizationId);
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapPricingRow);
}

export async function listCustomers(filters: CustomerListFilters = {}): Promise<Customer[]> {
  if (isDemoMode()) {
    let rows = getPhase01DemoState().customers;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      rows = rows.filter(
        (c) =>
          c.displayName.toLowerCase().includes(q) ||
          (c.phone?.includes(q) ?? false),
      );
    }
    if (filters.villageId) rows = rows.filter((c) => c.villageId === filters.villageId);
    if (filters.kind) rows = rows.filter((c) => c.kind === filters.kind);
    if (filters.hasBalance !== undefined) {
      rows = rows.filter((c) => Boolean(c.hasBalance) === filters.hasBalance);
    }
    return rows;
  }

  const org = await getOrgContext();
  const supabase = await createClient();
  let query = supabase.from("customers").select("*").eq("organization_id", org.organizationId);
  if (filters.villageId) query = query.eq("village_id", filters.villageId);
  if (filters.kind) query = query.eq("kind", filters.kind);
  const { data } = await query.order("display_name");
  if (!data) return [];
  let rows = (data as Record<string, unknown>[]).map(mapCustomerRow);
  if (filters.search) {
    const q = filters.search.toLowerCase();
    rows = rows.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        (c.phone?.includes(q) ?? false),
    );
  }
  return rows;
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  if (isDemoMode()) {
    return getPhase01DemoState().customers.find((c) => c.id === id) ?? null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("customers").select("*").eq("id", id).maybeSingle();
  return data ? mapCustomerRow(data as Record<string, unknown>) : null;
}

export async function matchCustomerByPhone(phone: string): Promise<{
  matches: Customer[];
  duplicateWarning: boolean;
}> {
  const needle = normalizePhone(phone);
  const customers = await listCustomers();
  const matches = customers.filter((c) => c.phone && normalizePhone(c.phone) === needle);
  return { matches, duplicateWarning: matches.length > 1 };
}

export async function upsertCustomer(input: UpsertCustomerInput): Promise<ServiceResult<Customer>> {
  const org = await getOrgContext();
  const now = new Date().toISOString();

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    const duplicate = state.customers.find(
      (c) =>
        c.phone &&
        normalizePhone(c.phone) === normalizePhone(input.phone) &&
        c.id !== input.id,
    );
    if (duplicate) {
      return {
        ok: false,
        error: {
          code: "DUPLICATE_PHONE",
          message: `Phone already used by ${duplicate.displayName}. Merge flow coming soon.`,
        },
      };
    }
    if (input.id) {
      const idx = state.customers.findIndex((c) => c.id === input.id);
      if (idx === -1) return { ok: false, error: { code: "NOT_FOUND", message: "Customer not found" } };
      const updated: Customer = {
        ...state.customers[idx]!,
        ...input,
        organizationId: org.organizationId,
        updatedAt: now,
      };
      state.customers[idx] = updated;
      return { ok: true, data: updated };
    }
    const created: Customer = {
      id: newDemoId("c"),
      organizationId: org.organizationId,
      kind: input.kind,
      displayName: input.displayName,
      phone: input.phone,
      whatsappPhone: input.whatsappPhone ?? null,
      villageId: input.villageId ?? null,
      farmerGroupId: input.farmerGroupId ?? null,
      languagePreference: input.languagePreference,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
      hasBalance: false,
    };
    state.customers.push(created);
    return { ok: true, data: created };
  }

  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    kind: input.kind,
    display_name: input.displayName,
    phone: input.phone,
    whatsapp_phone: input.whatsappPhone ?? null,
    village_id: input.villageId ?? null,
    farmer_group_id: input.farmerGroupId ?? null,
    language_preference: input.languagePreference,
    notes: input.notes ?? null,
  };
  if (input.id) {
    const { data, error } = await supabase.from("customers").update(row).eq("id", input.id).select().single();
    if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
    return { ok: true, data: mapCustomerRow(data as Record<string, unknown>) };
  }
  const { data, error } = await supabase.from("customers").insert(row).select().single();
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  return { ok: true, data: mapCustomerRow(data as Record<string, unknown>) };
}

export async function listFields(filters: {
  customerId?: string;
  villageId?: string;
} = {}): Promise<Field[]> {
  if (isDemoMode()) {
    let rows = getPhase01DemoState().fields;
    if (filters.customerId) rows = rows.filter((f) => f.customerId === filters.customerId);
    if (filters.villageId) rows = rows.filter((f) => f.villageId === filters.villageId);
    return rows;
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  let query = supabase.from("fields").select("*").eq("organization_id", org.organizationId);
  if (filters.customerId) query = query.eq("customer_id", filters.customerId);
  if (filters.villageId) query = query.eq("village_id", filters.villageId);
  const { data } = await query.order("created_at", { ascending: false });
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapFieldRow);
}

export async function upsertFieldWithConversion(
  input: UpsertFieldInput,
): Promise<ServiceResult<Field>> {
  const org = await getOrgContext();
  const now = new Date().toISOString();
  let areaAcres = input.areaAcres ?? null;
  let enteredUnit: string | null = null;
  let enteredValue: number | null = null;
  let bighaFactorUsed: number | null = null;

  if (input.bigha != null && input.bigha > 0) {
    bighaFactorUsed = org.bighaToAcreFactor;
    enteredUnit = "bigha";
    enteredValue = input.bigha;
    areaAcres = bighaToAcres(input.bigha, bighaFactorUsed);
  }

  if (areaAcres == null || areaAcres <= 0) {
    return { ok: false, error: { code: "INVALID_AREA", message: "Provide bigha or acres" } };
  }

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    if (input.id) {
      const idx = state.fields.findIndex((f) => f.id === input.id);
      if (idx === -1) return { ok: false, error: { code: "NOT_FOUND", message: "Field not found" } };
      const updated: Field = {
        ...state.fields[idx]!,
        customerId: input.customerId,
        villageId: input.villageId ?? null,
        label: input.label ?? null,
        areaAcres,
        enteredUnit,
        enteredValue,
        bighaFactorUsed,
        cropSeason: input.cropSeason ?? null,
        updatedAt: now,
      };
      state.fields[idx] = updated;
      return { ok: true, data: updated };
    }
    const created: Field = {
      id: newDemoId("f"),
      organizationId: org.organizationId,
      customerId: input.customerId,
      villageId: input.villageId ?? null,
      label: input.label ?? null,
      areaAcres,
      enteredUnit,
      enteredValue,
      bighaFactorUsed,
      cropSeason: input.cropSeason ?? null,
      createdAt: now,
      updatedAt: now,
    };
    state.fields.push(created);
    return { ok: true, data: created };
  }

  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    customer_id: input.customerId,
    village_id: input.villageId ?? null,
    label: input.label ?? null,
    area_acres: areaAcres,
    entered_unit: enteredUnit,
    entered_value: enteredValue,
    bigha_factor_used: bighaFactorUsed,
    crop_season: input.cropSeason ?? null,
  };
  if (input.id) {
    const { data, error } = await supabase.from("fields").update(row).eq("id", input.id).select().single();
    if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
    return { ok: true, data: mapFieldRow(data as Record<string, unknown>) };
  }
  const { data, error } = await supabase.from("fields").insert(row).select().single();
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  return { ok: true, data: mapFieldRow(data as Record<string, unknown>) };
}

export async function getActiveGroupRate(
  customerId: string,
  serviceCatalogItemId: string,
): Promise<{ rateInr: number; source: "group" | "default" } | null> {
  const customer = await getCustomerById(customerId);
  if (!customer) return null;

  const { listCatalogItems } = await import("@/lib/services/catalogue");
  const catalog = await listCatalogItems();
  const item = catalog.find((c) => c.id === serviceCatalogItemId);
  if (!item) return null;

  const agreements = await listPricingAgreements();
  const today = new Date().toISOString().slice(0, 10);

  const groupMatch = agreements.find((a) => {
    if (a.serviceCatalogItemId !== serviceCatalogItemId) return false;
    if (customer.farmerGroupId && a.farmerGroupId === customer.farmerGroupId) {
      if (a.validFrom && a.validFrom > today) return false;
      if (a.validTo && a.validTo < today) return false;
      return true;
    }
    return false;
  });

  if (groupMatch) {
    return { rateInr: groupMatch.rateInr, source: "group" };
  }
  return { rateInr: item.defaultRateInr, source: "default" };
}

function mapVillageRow(row: Record<string, unknown>): Village {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    name: String(row.name),
    district: (row.district as string) ?? null,
    travelMinutesFromYard: row.travel_minutes_from_yard != null ? Number(row.travel_minutes_from_yard) : null,
  };
}

function mapGroupRow(row: Record<string, unknown>): FarmerGroup {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    name: String(row.name),
    villageId: (row.village_id as string) ?? null,
    leaderName: (row.leader_name as string) ?? null,
    agreedDiscountBps: Number(row.agreed_discount_bps ?? 0),
  };
}

function mapPricingRow(row: Record<string, unknown>): PricingAgreement {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    serviceCatalogItemId: String(row.service_catalog_item_id),
    farmerGroupId: (row.farmer_group_id as string) ?? null,
    customerId: (row.customer_id as string) ?? null,
    unit: String(row.unit),
    rateInr: Number(row.rate_inr),
    validFrom: (row.valid_from as string) ?? null,
    validTo: (row.valid_to as string) ?? null,
  };
}

function mapCustomerRow(row: Record<string, unknown>): Customer {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    kind: row.kind as Customer["kind"],
    displayName: String(row.display_name),
    phone: (row.phone as string) ?? null,
    whatsappPhone: (row.whatsapp_phone as string) ?? null,
    villageId: (row.village_id as string) ?? null,
    farmerGroupId: (row.farmer_group_id as string) ?? null,
    languagePreference: (row.language_preference as Customer["languagePreference"]) ?? "hi",
    notes: (row.notes as string) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapFieldRow(row: Record<string, unknown>): Field {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    customerId: String(row.customer_id),
    villageId: (row.village_id as string) ?? null,
    label: (labelNullable(row.label)),
    areaAcres: Number(row.area_acres),
    enteredUnit: (row.entered_unit as string) ?? null,
    enteredValue: row.entered_value != null ? Number(row.entered_value) : null,
    bighaFactorUsed: row.bigha_factor_used != null ? Number(row.bigha_factor_used) : null,
    cropSeason: (row.crop_season as string) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function labelNullable(value: unknown): string | null {
  if (value == null || value === "") return null;
  return String(value);
}