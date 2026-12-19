import type { CropSeason, CropStage, StageStatus } from "@/lib/types/farm";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";
import { useLiveBackend } from "@/constants/app-config";

const stageMap: Record<string, StageStatus> = {
  upcoming: "upcoming",
  current: "current",
  booked: "booked",
  completed: "completed",
};

type SeasonRow = {
  id: string;
  field_id: string;
  title: string;
  crop: string;
  season_label: string;
  status: string;
  crop_season_stages?: StageRow[];
};

type StageRow = {
  id: string;
  position: number;
  title: string;
  subtitle: string | null;
  status: string;
  service_catalog_item_id: string | null;
  target_date: string | null;
  booking_id: string | null;
};

function mapStage(row: StageRow): CropStage {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? "",
    status: stageMap[row.status] ?? "upcoming",
    catalogEquipmentId: row.service_catalog_item_id ?? undefined,
    targetDate: row.target_date ?? undefined,
    bookingId: row.booking_id ?? undefined,
  };
}

function mapSeason(row: SeasonRow): CropSeason {
  const stages = (row.crop_season_stages ?? [])
    .sort((a, b) => a.position - b.position)
    .map(mapStage);
  return {
    id: row.id,
    fieldId: row.field_id,
    title: row.title,
    crop: row.crop,
    season: row.season_label,
    status: (row.status as CropSeason["status"]) ?? "active",
    stages,
  };
}

export async function fetchCropSeasons(customerId: string): Promise<{
  seasons: CropSeason[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) {
    return { seasons: [], error: "Supabase is not configured" };
  }

  const { data, error } = await supabase
    .from("crop_seasons")
    .select(
      "id, field_id, title, crop, season_label, status, crop_season_stages(id, position, title, subtitle, status, service_catalog_item_id, target_date, booking_id)",
    )
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) {
    return { seasons: [], error: humanizeSupabaseError(error.message) };
  }

  return { seasons: (data ?? []).map((r) => mapSeason(r as unknown as SeasonRow)) };
}

export async function createCropSeasonInErp(params: {
  fieldId: string;
  title: string;
  crop: string;
  seasonLabel: string;
  startDate?: string;
  template?: string;
}): Promise<{ seasonId?: string; error?: string }> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };

  const { data, error } = await supabase.rpc("create_crop_season", {
    p_field_id: params.fieldId,
    p_title: params.title,
    p_crop: params.crop,
    p_season_label: params.seasonLabel,
    p_start_date: params.startDate ?? null,
    p_template: params.template ?? "kharif_soybean",
  });

  if (error) return { error: humanizeSupabaseError(error.message) };
  const seasonId = data as string;
  await supabase.rpc("link_season_stages_to_catalog", { p_season_id: seasonId });
  return { seasonId };
}

export async function updateCropStageStatus(
  stageId: string,
  status: "upcoming" | "current" | "booked" | "completed",
): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { error } = await supabase
    .from("crop_season_stages")
    .update({ status })
    .eq("id", stageId);
  if (error) return { error: humanizeSupabaseError(error.message) };
  return {};
}

export async function deleteCropSeason(seasonId: string): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { error } = await supabase.from("crop_seasons").delete().eq("id", seasonId);
  if (error) return { error: humanizeSupabaseError(error.message) };
  return {};
}