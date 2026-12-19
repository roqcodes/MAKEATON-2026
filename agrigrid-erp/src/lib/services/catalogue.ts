import { getPhase01DemoState, newDemoId } from "@/lib/dev/phase01-store";
import type { ServiceCatalogItem } from "@/lib/domain/customers/types";
import { isDemoMode } from "@/lib/data/runtime";
import type { ServiceResult } from "@/lib/services/interfaces";
import { getOrgContext } from "@/lib/services/org";
import { createClient } from "@/lib/supabase/server";

export type UpsertCatalogItemInput = {
  id?: string;
  code: string;
  name: string;
  description?: string | null;
  defaultUnit: string;
  defaultRateInr: number;
  requiresOperator: boolean;
  requiresTractor: boolean;
  isActive: boolean;
  resourceRequirements?: Record<string, unknown> | null;
};

export async function listCatalogItems(activeOnly = false): Promise<ServiceCatalogItem[]> {
  if (isDemoMode()) {
    let items = getPhase01DemoState().catalog;
    if (activeOnly) items = items.filter((i) => i.isActive);
    return items;
  }
  const org = await getOrgContext();
  const supabase = await createClient();
  let query = supabase.from("service_catalog_items").select("*").eq("organization_id", org.organizationId);
  if (activeOnly) query = query.eq("is_active", true);
  const { data } = await query.order("name");
  if (!data) return [];
  return (data as Record<string, unknown>[]).map(mapCatalogRow);
}

export async function upsertCatalogItem(
  input: UpsertCatalogItemInput,
): Promise<ServiceResult<ServiceCatalogItem>> {
  const org = await getOrgContext();

  if (isDemoMode()) {
    const state = getPhase01DemoState();
    if (input.id) {
      const idx = state.catalog.findIndex((c) => c.id === input.id);
      if (idx === -1) return { ok: false, error: { code: "NOT_FOUND", message: "Service not found" } };
      const updated: ServiceCatalogItem = {
        ...state.catalog[idx]!,
        ...input,
        organizationId: org.organizationId,
        description: input.description ?? null,
        resourceRequirements: input.resourceRequirements ?? state.catalog[idx]!.resourceRequirements ?? null,
      };
      state.catalog[idx] = updated;
      return { ok: true, data: updated };
    }
    const created: ServiceCatalogItem = {
      id: newDemoId("svc"),
      organizationId: org.organizationId,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      defaultUnit: input.defaultUnit,
      defaultRateInr: input.defaultRateInr,
      requiresOperator: input.requiresOperator,
      requiresTractor: input.requiresTractor,
      isActive: input.isActive,
      resourceRequirements: input.resourceRequirements ?? null,
    };
    state.catalog.push(created);
    return { ok: true, data: created };
  }

  const supabase = await createClient();
  const row = {
    organization_id: org.organizationId,
    code: input.code,
    name: input.name,
    description: input.description ?? null,
    default_unit: input.defaultUnit,
    default_rate_inr: input.defaultRateInr,
    requires_operator: input.requiresOperator,
    requires_tractor: input.requiresTractor,
    is_active: input.isActive,
  };
  if (input.id) {
    const { data, error } = await supabase
      .from("service_catalog_items")
      .update(row)
      .eq("id", input.id)
      .select()
      .single();
    if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
    return { ok: true, data: mapCatalogRow(data as Record<string, unknown>) };
  }
  const { data, error } = await supabase.from("service_catalog_items").insert(row).select().single();
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  return { ok: true, data: mapCatalogRow(data as Record<string, unknown>) };
}

function mapCatalogRow(row: Record<string, unknown>): ServiceCatalogItem {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    code: String(row.code),
    name: String(row.name),
    description: (row.description as string) ?? null,
    defaultUnit: String(row.default_unit),
    defaultRateInr: Number(row.default_rate_inr),
    requiresOperator: Boolean(row.requires_operator),
    requiresTractor: Boolean(row.requires_tractor),
    isActive: Boolean(row.is_active),
    resourceRequirements: null,
  };
}