import type { CatalogItem, EquipmentCategory, PricingUnit } from "@/lib/types/catalog";
import { organizationId, useLiveBackend } from "@/constants/app-config";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

type AssetRow = {
  id: string;
  kind: string;
  category: string | null;
  name: string;
  registration_no: string | null;
  sku: string | null;
  status: string;
  make_model: string | null;
  mobile_description: string | null;
  mobile_list_rate_inr: number | null;
  mobile_pricing_unit: string | null;
  daily_rate_inr: number | null;
  deposit_inr?: number | null;
  qty_available: number | null;
  image_url: string | null;
  image_data_url: string | null;
};

/** Mirror ERP src/lib/media/asset-imagery.ts + resolve-asset-image.ts so both apps display identical photos */
const ERP_PHOTOS = {
  tractor:
    "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
  combine:
    "https://images.unsplash.com/photo-1592982538147-9af62a69b5a0?auto=format&fit=crop&w=800&q=80",
  straw_reaper:
    "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80",
  implement:
    "https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80",
  default:
    "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=800&q=80",
} as const;

const PATCHED_FALLBACK_URLS = new Set([
  "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
]);

function mapAssetCategory(
  kind: string,
  category: string | null,
  name?: string,
): Exclude<EquipmentCategory, "all"> {
  if (kind === "harvester") return "harvester";
  if (kind === "tool") return "sprayer";
  if (
    category === "seed_drill" ||
    category === "seed drill" ||
    (name && name.toLowerCase().includes("drill"))
  ) {
    return "seed_drill";
  }
  if (category === "straw_reaper") return "harvester";
  return "tractor";
}

function resolveErpAssetFields(row: AssetRow): { imageUrl?: string; imageDataUrl?: string } {
  const url = row.image_url?.trim();
  const data = row.image_data_url?.trim();
  const isPatchedFallback = Boolean(url && PATCHED_FALLBACK_URLS.has(url));

  if (url && /^https?:\/\//i.test(url) && !(isPatchedFallback && data)) {
    return { imageUrl: url };
  }
  if (data && /^https?:\/\//i.test(data)) return { imageUrl: data };
  if (data?.startsWith("data:image/")) return { imageDataUrl: data };
  if (url && /^https?:\/\//i.test(url)) return { imageUrl: url };
  return {};
}

function resolveImage(row: AssetRow): string {
  const { imageUrl, imageDataUrl } = resolveErpAssetFields(row);
  if (imageUrl) return imageUrl;
  if (imageDataUrl) return imageDataUrl;

  if (row.kind === "tool") {
    return ERP_PHOTOS.tractor;
  }
  if (row.kind === "implement") {
    return ERP_PHOTOS.implement;
  }

  let base: string = ERP_PHOTOS.default;
  const cat = (row.category ?? "").toLowerCase();
  const name = row.name.toLowerCase();
  if (row.kind === "harvester") {
    base = cat === "straw_reaper" || name.includes("reaper")
      ? ERP_PHOTOS.straw_reaper
      : ERP_PHOTOS.combine;
  } else if (row.kind === "tractor") {
    base = ERP_PHOTOS.tractor;
  }
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}sig=${encodeURIComponent(row.id.slice(0, 8))}`;
}

function mapAssetRow(row: AssetRow): CatalogItem {
  const category = mapAssetCategory(row.kind, row.category, row.name);
  const isTool = row.kind === "tool";
  const unit = (
    isTool
      ? "day"
      : row.mobile_pricing_unit === "acre" ||
          row.mobile_pricing_unit === "day" ||
          row.mobile_pricing_unit === "hour"
        ? row.mobile_pricing_unit
        : "hour"
  ) as PricingUnit;

  const rate =
    row.mobile_list_rate_inr != null
      ? Number(row.mobile_list_rate_inr)
      : isTool && row.daily_rate_inr != null
        ? Number(row.daily_rate_inr)
        : 0;

  const qty = Number(row.qty_available ?? 0);
  const available = row.status === "available" && (isTool ? qty > 0 : true);

  const summary =
    row.mobile_description?.trim() ||
    [row.make_model, row.registration_no].filter(Boolean).join(" · ") ||
    "Fleet unit from your yard";

  return {
    id: row.id,
    code: row.sku ?? row.registration_no ?? row.kind,
    kind:
      row.kind === "tractor" ||
      row.kind === "harvester" ||
      row.kind === "implement" ||
      row.kind === "tool"
        ? row.kind
        : "tractor",
    name: row.name,
    summary,
    category,
    priceInr: rate,
    depositInr: isTool && row.deposit_inr != null ? Number(row.deposit_inr) : undefined,
    unit,
    available,
    imageUrl: resolveImage(row),
    details: [
      row.registration_no ? `Reg. ${row.registration_no}` : "Registered with yard",
      isTool
        ? `${qty} available${row.deposit_inr != null ? ` · Deposit ₹${Number(row.deposit_inr).toLocaleString("en-IN")}` : ""}`
        : `Status: ${String(row.status).replace("_", " ")}`,
    ],
  };
}

const catalogCache = new Map<string, CatalogItem>();

/** Prefer signed-in farmer's org; else env default (must match ERP yard). */
async function resolveFleetOrgId(): Promise<string> {
  if (!supabase) return organizationId;
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return organizationId;

  const { data: customer } = await supabase
    .from("customers")
    .select("organization_id")
    .eq("auth_user_id", uid)
    .maybeSingle();

  const org = (customer as { organization_id?: string } | null)?.organization_id;
  return org ?? organizationId;
}

function fleetRpcHint(code: string | undefined, message: string): string {
  if (
    code === "PGRST202" ||
    code === "42883" ||
    message.includes("list_mobile_fleet") ||
    message.includes("Could not find the function")
  ) {
    return " Database setup: run agrigrid-erp/supabase/fix-mobile-fleet.sql in Supabase SQL editor, then reload the app.";
  }
  return "";
}

export type CatalogResult = {
  items: CatalogItem[];
  error?: string;
  orgId?: string;
};

export async function fetchEquipmentCatalog(): Promise<CatalogResult> {
  if (!useLiveBackend || !supabase) {
    return { items: [], error: "Supabase is not configured" };
  }

  const orgId = await resolveFleetOrgId();

  const { data, error } = await supabase.rpc("list_mobile_fleet", {
    p_organization_id: orgId,
  });

  if (error) {
    const msg = humanizeSupabaseError(error.message);
    return {
      items: [],
      orgId,
      error: msg + fleetRpcHint(error.code, error.message),
    };
  }

  const rows = Array.isArray(data) ? (data as AssetRow[]) : [];
  const items = rows.map((r) => mapAssetRow(r));
  for (const item of items) catalogCache.set(item.id, item);

  if (items.length === 0) {
    return {
      items: [],
      orgId,
      error: `No machines are published for yard org ${orgId}. In Supabase, run: select * from list_mobile_fleet('${orgId}'::uuid); — if that returns rows, restart Expo with a cleared cache.`,
    };
  }

  return { items, orgId };
}

export async function resolveCatalogItem(id: string): Promise<CatalogItem | undefined> {
  if (catalogCache.has(id)) return catalogCache.get(id);
  const fromList = await fetchEquipmentCatalog();
  const hit = fromList.items.find((i) => i.id === id);
  if (hit) return hit;
  return undefined;
}

/** @deprecated Fleet is keyed by asset id */
export async function resolveCatalogItemByCode(
  code: string,
): Promise<CatalogItem | undefined> {
  const { items } = await fetchEquipmentCatalog();
  return items.find((i) => i.code === code);
}