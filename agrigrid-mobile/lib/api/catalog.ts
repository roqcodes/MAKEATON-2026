import { seedCatalogItems } from "@/data/seed/catalog-items";
import type { CatalogItem, EquipmentCategory, PricingUnit } from "@/lib/types/catalog";
import { organizationId, useLiveBackend } from "@/constants/app-config";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

type ServiceRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  default_unit: string;
  default_rate_inr: number;
};

const codeCategory: Record<string, Exclude<EquipmentCategory, "all">> = {
  TRACTOR_ROTAVATOR: "tractor",
  ROTAVATOR_COMBO: "tractor",
  SEED_DRILL: "seed_drill",
  COMBINE: "harvester",
  STRAW_REAPER: "harvester",
  SMALL_TOOL: "sprayer",
};

const defaultImages: Record<string, string> = {
  tractor:
    "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80",
  seed_drill:
    "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80",
  harvester:
    "https://images.unsplash.com/photo-1500387465864-07762775de25?w=800&q=80",
  sprayer:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80",
};

function mapRow(row: ServiceRow): CatalogItem {
  const category = codeCategory[row.code] ?? "tractor";
  const unit = (row.default_unit === "fixed" ? "day" : row.default_unit) as PricingUnit;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    summary: row.description ?? "Driver & fuel as per yard policy",
    category,
    priceInr: Number(row.default_rate_inr),
    unit,
    available: true,
    imageUrl: defaultImages[category] ?? defaultImages.tractor,
    details: ["Rates from Dharti Agri Rentals catalogue", "Slot confirmed by yard within 30 minutes"],
  };
}

export type CatalogResult = {
  items: CatalogItem[];
  source: "live" | "seed";
  error?: string;
};

export async function fetchEquipmentCatalog(): Promise<CatalogResult> {
  if (!useLiveBackend || !supabase) {
    return {
      items: seedCatalogItems,
      source: "seed",
      error: "Supabase is not configured — showing default fleet services.",
    };
  }

  const { data, error } = await supabase
    .from("service_catalog_items")
    .select("id, code, name, description, default_unit, default_rate_inr")
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("name");

  if (error) {
    const message = humanizeSupabaseError(error.message);
    return {
      items: seedCatalogItems,
      source: "seed",
      error: message,
    };
  }

  const items = (data ?? []).map((r) => mapRow(r as ServiceRow));
  if (items.length === 0) {
    for (const item of seedCatalogItems) catalogCache.set(item.id, item);
    return {
      items: seedCatalogItems,
      source: "seed",
      error:
        "Live catalogue is empty. Showing yard defaults — ask staff to seed service_catalog_items in Supabase.",
    };
  }

  for (const item of items) catalogCache.set(item.id, item);
  return { items, source: "live" };
}

const catalogCache = new Map<string, CatalogItem>();

export async function resolveCatalogItem(id: string): Promise<CatalogItem | undefined> {
  if (catalogCache.has(id)) return catalogCache.get(id);
  if (!useLiveBackend || !supabase) return undefined;
  const { data } = await supabase
    .from("service_catalog_items")
    .select("id, code, name, description, default_unit, default_rate_inr")
    .eq("id", id)
    .maybeSingle();
  if (!data) return undefined;
  const item = mapRow(data as ServiceRow);
  catalogCache.set(id, item);
  return item;
}

export async function resolveCatalogItemByCode(
  code: string,
): Promise<CatalogItem | undefined> {
  if (!useLiveBackend || !supabase) return undefined;
  const { data } = await supabase
    .from("service_catalog_items")
    .select("id, code, name, description, default_unit, default_rate_inr")
    .eq("organization_id", organizationId)
    .eq("code", code)
    .eq("is_active", true)
    .maybeSingle();
  if (!data) return undefined;
  const item = mapRow(data as ServiceRow);
  catalogCache.set(item.id, item);
  return item;
}