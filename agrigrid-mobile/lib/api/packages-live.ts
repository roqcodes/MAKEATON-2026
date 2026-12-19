import type { SeasonalPackage } from "@/lib/types/package";
import { organizationId, useLiveBackend } from "@/constants/app-config";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

export async function fetchServicePackages(): Promise<{
  packages: SeasonalPackage[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) {
    return { packages: [], error: "Supabase is not configured" };
  }

  const { data, error } = await supabase
    .from("service_packages")
    .select(
      "id, code, title, crop, description, list_total_inr, bundle_total_inr, group_discount_inr, service_package_items(id, position, title, period_label, amount_inr, service_catalog_item_id)",
    )
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("title");

  if (error) {
    return { packages: [], error: humanizeSupabaseError(error.message) };
  }

  const packages: SeasonalPackage[] = (data ?? []).map((raw) => {
    const row = raw as {
      id: string;
      code: string;
      title: string;
      crop: string;
      description: string | null;
      list_total_inr: number;
      bundle_total_inr: number;
      group_discount_inr: number;
      service_package_items: {
        id: string;
        position: number;
        title: string;
        period_label: string | null;
        amount_inr: number;
        service_catalog_item_id: string | null;
      }[];
    };
    const lineItems = (row.service_package_items ?? [])
      .sort((a, b) => a.position - b.position)
      .map((li) => ({
        id: li.id,
        title: li.title,
        period: li.period_label ?? "",
        amountInr: Number(li.amount_inr),
        catalogItemId: li.service_catalog_item_id ?? undefined,
      }));
    const savings = Number(row.list_total_inr) - Number(row.bundle_total_inr);
    return {
      id: row.id,
      code: row.code,
      title: row.title,
      crop: row.crop,
      savingsInr: savings,
      lineItems,
      listTotalInr: Number(row.list_total_inr),
      bundleTotalInr: Number(row.bundle_total_inr),
      groupDiscountInr: Number(row.group_discount_inr),
      description: row.description ?? "",
    };
  });

  return { packages };
}

export async function enrollInPackage(params: {
  customerId: string;
  packageId: string;
  seasonId?: string;
  villageGroupOptIn: boolean;
  estimatedTotalInr: number;
}): Promise<{ enrollmentId?: string; error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { data, error } = await supabase
    .from("package_enrollments")
    .insert({
      organization_id: organizationId,
      customer_id: params.customerId,
      package_id: params.packageId,
      season_id: params.seasonId ?? null,
      village_group_opt_in: params.villageGroupOptIn,
      estimated_total_inr: params.estimatedTotalInr,
      status: "requested",
    })
    .select("id")
    .single();
  if (error) return { error: humanizeSupabaseError(error.message) };
  return { enrollmentId: data.id as string };
}