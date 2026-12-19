import type { Customer, Field, Village, FarmerGroup, PricingAgreement } from "@/lib/domain/customers/types";
import type { ServiceResult } from "@/lib/services/interfaces";
import { getOrgContext } from "@/lib/services/org";
import { uploadImageDataUrl } from "@/lib/server/storage-media";
import { bighaToAcres } from "@/lib/validation/common";
import {
  setFarmerGroupMembersSchema,
  upsertFarmerGroupSchema,
  upsertPricingAgreementSchema,
  upsertVillageSchema,
  type SetFarmerGroupMembersSchemaInput,
  type UpsertFarmerGroupSchemaInput,
  type UpsertPricingAgreementSchemaInput,
  type UpsertVillageSchemaInput,
} from "@/lib/validation/villages";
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
  photoDataUrl?: string | null;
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
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data } = await supabase
    .from("farmer_groups")
    .select("*")
    .eq("organization_id", org.organizationId)
    .order("name");
  if (!data) return [];

  const linksByGroup = new Map<string, string[]>();
  const { data: linkRows, error: linkErr } = await supabase
    .from("farmer_group_villages")
    .select("farmer_group_id, village_id")
    .eq("organization_id", org.organizationId);
  if (!linkErr && linkRows) {
    for (const row of linkRows as { farmer_group_id: string; village_id: string }[]) {
      const existing = linksByGroup.get(row.farmer_group_id) ?? [];
      if (!existing.includes(row.village_id)) existing.push(row.village_id);
      linksByGroup.set(row.farmer_group_id, existing);
    }
  }

  return (data as Record<string, unknown>[]).map((row) =>
    mapGroupRow(row, linksByGroup.get(String(row.id))),
  );
}

export async function listPricingAgreements(): Promise<PricingAgreement[]> {
  const org = await getOrgContext();
  const supabase = await createClient();
  const { data } = await supabase
    .from("pricing_agreements")
    .select("*")
    .eq("organization_id", org.organizationId);
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapPricingRow);
}

export async function upsertVillage(input: UpsertVillageSchemaInput): Promise<ServiceResult<Village>> {
  const parsed = upsertVillageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid village details" },
    };
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    name: parsed.data.name,
    district: parsed.data.district,
    travel_minutes_from_yard: parsed.data.travelMinutesFromYard,
  };
  const query = parsed.data.id
    ? supabase
        .from("villages")
        .update(row)
        .eq("id", parsed.data.id)
        .eq("organization_id", org.organizationId)
    : supabase.from("villages").insert(row);
  const { data, error } = await query.select().single();
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: { code: "DUPLICATE", message: "A village with that name already exists." } };
    }
    return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  }
  return { ok: true, data: mapVillageRow(data as Record<string, unknown>) };
}

export async function upsertFarmerGroup(
  input: UpsertFarmerGroupSchemaInput,
): Promise<ServiceResult<FarmerGroup>> {
  const parsed = upsertFarmerGroupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid group details" },
    };
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const villageIds = parsed.data.villageIds;

  // Validate leader is an existing registered farmer belonging to one of the group's villages.
  const { data: leaderRow, error: leaderErr } = await supabase
    .from("customers")
    .select("id, display_name, kind, village_id")
    .eq("id", parsed.data.leaderCustomerId)
    .eq("organization_id", org.organizationId)
    .maybeSingle();
  if (leaderErr || !leaderRow) {
    return {
      ok: false,
      error: { code: "INVALID_LEADER", message: "Selected leader must be an existing registered farmer." },
    };
  }
  const leader = leaderRow as { id: string; display_name: string; kind: string; village_id: string | null };
  if (leader.kind !== "farmer") {
    return {
      ok: false,
      error: { code: "INVALID_LEADER", message: "Group leader must be a registered farmer account." },
    };
  }
  if (!leader.village_id || !villageIds.includes(leader.village_id)) {
    return {
      ok: false,
      error: {
        code: "INELIGIBLE_LEADER",
        message: "Group leader must belong to one of the villages selected for this group.",
      },
    };
  }

  const baseRow = {
    organization_id: org.organizationId,
    name: parsed.data.name,
    village_id: villageIds[0] ?? null,
    leader_name: leader.display_name,
    agreed_discount_bps: Math.round(parsed.data.agreedDiscountPct * 100),
  };

  let data: Record<string, unknown> | null = null;
  let error: { message: string; code?: string } | null = null;

  const withLeaderId = { ...baseRow, leader_customer_id: leader.id };
  const attempt = parsed.data.id
    ? supabase
        .from("farmer_groups")
        .update(withLeaderId)
        .eq("id", parsed.data.id)
        .eq("organization_id", org.organizationId)
    : supabase.from("farmer_groups").insert(withLeaderId);
  const res = await attempt.select().single();
  if (res.error && res.error.message.includes("leader_customer_id")) {
    // Graceful fallback if migration 20261220140000 has not yet been applied.
    const fallback = parsed.data.id
      ? supabase
          .from("farmer_groups")
          .update(baseRow)
          .eq("id", parsed.data.id)
          .eq("organization_id", org.organizationId)
      : supabase.from("farmer_groups").insert(baseRow);
    const fbRes = await fallback.select().single();
    data = fbRes.data as Record<string, unknown> | null;
    error = fbRes.error;
  } else {
    data = res.data as Record<string, unknown> | null;
    error = res.error;
  }

  if (error || !data) {
    return { ok: false, error: { code: "DB_ERROR", message: error?.message ?? "Failed to save farmer group." } };
  }

  const groupId = String(data.id);

  // Sync multi-village junction table.
  const { error: deleteErr } = await supabase
    .from("farmer_group_villages")
    .delete()
    .eq("farmer_group_id", groupId)
    .eq("organization_id", org.organizationId);
  if (deleteErr) {
    if (villageIds.length > 1) {
      return {
        ok: false,
        error: {
          code: "MIGRATION_REQUIRED",
          message:
            "Saving multiple villages requires applying migration 20261220140000_farmer_group_villages.sql in Supabase.",
        },
      };
    }
  } else if (villageIds.length > 0) {
    const { error: insertErr } = await supabase.from("farmer_group_villages").insert(
      villageIds.map((villageId) => ({
        organization_id: org.organizationId,
        farmer_group_id: groupId,
        village_id: villageId,
      })),
    );
    if (insertErr) {
      return { ok: false, error: { code: "DB_ERROR", message: insertErr.message } };
    }
  }

  // Ensure leader is linked to their group.
  await supabase
    .from("customers")
    .update({ farmer_group_id: groupId })
    .eq("id", leader.id)
    .eq("organization_id", org.organizationId);

  // Automatically unlink existing members whose village is no longer covered by this group.
  const { data: currentMembers } = await supabase
    .from("customers")
    .select("id, village_id")
    .eq("organization_id", org.organizationId)
    .eq("farmer_group_id", groupId);
  if (currentMembers) {
    const ineligibleIds = (currentMembers as { id: string; village_id: string | null }[])
      .filter((m) => m.id !== leader.id && (!m.village_id || !villageIds.includes(m.village_id)))
      .map((m) => m.id);
    if (ineligibleIds.length > 0) {
      await supabase
        .from("customers")
        .update({ farmer_group_id: null })
        .in("id", ineligibleIds)
        .eq("organization_id", org.organizationId);
    }
  }

  return {
    ok: true,
    data: mapGroupRow({ ...data, leader_customer_id: leader.id }, villageIds),
  };
}

export async function setFarmerGroupMembers(
  input: SetFarmerGroupMembersSchemaInput,
): Promise<ServiceResult<{ farmerGroupId: string; memberCount: number }>> {
  const parsed = setFarmerGroupMembersSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid member list" },
    };
  }
  const org = await getOrgContext();
  const supabase = await createClient();

  const groups = await listFarmerGroups();
  const group = groups.find((g) => g.id === parsed.data.farmerGroupId);
  if (!group) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Farmer group not found." } };
  }
  const allowedVillages = new Set(group.villageIds.length > 0 ? group.villageIds : group.villageId ? [group.villageId] : []);
  if (allowedVillages.size === 0) {
    return {
      ok: false,
      error: { code: "NO_VILLAGES", message: "Assign at least one village to this group before allocating farmers." },
    };
  }

  const targetIds = new Set(parsed.data.customerIds);
  if (group.leaderCustomerId) targetIds.add(group.leaderCustomerId);

  const { data: orgCustomers, error: custErr } = await supabase
    .from("customers")
    .select("id, display_name, kind, village_id, farmer_group_id")
    .eq("organization_id", org.organizationId);
  if (custErr || !orgCustomers) {
    return { ok: false, error: { code: "DB_ERROR", message: custErr?.message ?? "Failed to load farmers." } };
  }

  const all = orgCustomers as {
    id: string;
    display_name: string;
    kind: string;
    village_id: string | null;
    farmer_group_id: string | null;
  }[];
  const byId = new Map(all.map((c) => [c.id, c]));

  for (const cid of targetIds) {
    const farmer = byId.get(cid);
    if (!farmer) {
      return { ok: false, error: { code: "NOT_FOUND", message: "One of the selected farmers does not exist." } };
    }
    if (farmer.kind !== "farmer") {
      return {
        ok: false,
        error: { code: "INELIGIBLE", message: `${farmer.display_name} is not registered as a farmer.` },
      };
    }
    if (!farmer.village_id || !allowedVillages.has(farmer.village_id)) {
      return {
        ok: false,
        error: {
          code: "INELIGIBLE_VILLAGE",
          message: `${farmer.display_name} does not belong to any village covered by ${group.name}.`,
        },
      };
    }
  }

  const toRemove = all
    .filter((c) => c.farmer_group_id === group.id && !targetIds.has(c.id))
    .map((c) => c.id);
  const toAdd = Array.from(targetIds);

  if (toRemove.length > 0) {
    const { error: remErr } = await supabase
      .from("customers")
      .update({ farmer_group_id: null })
      .in("id", toRemove)
      .eq("organization_id", org.organizationId);
    if (remErr) {
      return { ok: false, error: { code: "DB_ERROR", message: remErr.message } };
    }
  }

  if (toAdd.length > 0) {
    const { error: addErr } = await supabase
      .from("customers")
      .update({ farmer_group_id: group.id })
      .in("id", toAdd)
      .eq("organization_id", org.organizationId);
    if (addErr) {
      return { ok: false, error: { code: "DB_ERROR", message: addErr.message } };
    }
  }

  return { ok: true, data: { farmerGroupId: group.id, memberCount: toAdd.length } };
}

export async function upsertPricingAgreement(
  input: UpsertPricingAgreementSchemaInput,
): Promise<ServiceResult<PricingAgreement>> {
  const parsed = upsertPricingAgreementSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid pricing agreement" },
    };
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    farmer_group_id: parsed.data.farmerGroupId,
    service_catalog_item_id: parsed.data.serviceCatalogItemId,
    unit: parsed.data.unit,
    rate_inr: parsed.data.rateInr,
    valid_from: parsed.data.validFrom,
    valid_to: parsed.data.validTo,
  };
  const query = parsed.data.id
    ? supabase
        .from("pricing_agreements")
        .update(row)
        .eq("id", parsed.data.id)
        .eq("organization_id", org.organizationId)
    : supabase.from("pricing_agreements").insert(row);
  const { data, error } = await query.select().single();
  if (error) {
    return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  }
  return { ok: true, data: mapPricingRow(data as Record<string, unknown>) };
}

export async function deletePricingAgreement(id: string): Promise<ServiceResult<{ id: string }>> {
  const org = await getOrgContext();
  const supabase = await createClient();
  const { error } = await supabase
    .from("pricing_agreements")
    .delete()
    .eq("id", id)
    .eq("organization_id", org.organizationId);
  if (error) {
    return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  }
  return { ok: true, data: { id } };
}

export async function listCustomers(filters: CustomerListFilters = {}): Promise<Customer[]> {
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
  const supabase = await createClient();
  let photoUrl: string | null = null;
  let photoDataUrl: string | null = null;
  if (input.photoDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "customer-photos",
      folder: org.organizationId,
      fileName: input.id ?? crypto.randomUUID(),
      value: input.photoDataUrl,
    });
    if (uploaded.publicUrl) {
      photoUrl = uploaded.publicUrl;
    } else {
      photoDataUrl = input.photoDataUrl;
    }
  }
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
    ...(photoUrl ? { photo_url: photoUrl, photo_data_url: null } : {}),
    ...(photoDataUrl ? { photo_data_url: photoDataUrl } : {}),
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

function mapGroupRow(row: Record<string, unknown>, linkedVillageIds?: string[]): FarmerGroup {
  const legacyVillageId = (row.village_id as string) ?? null;
  const merged = new Set<string>(linkedVillageIds ?? []);
  if (legacyVillageId && merged.size === 0) merged.add(legacyVillageId);
  const villageIds = Array.from(merged);
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    name: String(row.name),
    villageId: legacyVillageId ?? villageIds[0] ?? null,
    villageIds,
    leaderCustomerId: (row.leader_customer_id as string) ?? null,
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
    photoDataUrl: (row.photo_url as string) ?? (row.photo_data_url as string) ?? undefined,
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
    label: labelNullable(row.label),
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