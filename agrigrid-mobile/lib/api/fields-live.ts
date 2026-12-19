import { DEFAULT_BIGHA_FACTOR } from "@/lib/field-units";
import type { FarmField } from "@/stores/useFarmStore";
import { useFarmStore } from "@/stores/useFarmStore";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";
import { useLiveBackend } from "@/constants/app-config";

const fieldImage =
  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80";

type FieldRow = {
  id: string;
  label: string | null;
  area_acres: number;
  entered_value: number | null;
  entered_unit: string | null;
  bigha_factor_used: number | null;
  crop_season: string | null;
  villages?: { name: string } | { name: string }[] | null;
};

function mapField(row: FieldRow): FarmField {
  const villageJoined = Array.isArray(row.villages)
    ? row.villages[0]?.name
    : row.villages?.name;
  const bigha =
    row.entered_unit === "bigha" && row.entered_value != null
      ? Number(row.entered_value)
      : Number(row.area_acres) / (row.bigha_factor_used ?? DEFAULT_BIGHA_FACTOR);

  return {
    id: row.id,
    label: row.label ?? "Field",
    cropName: row.crop_season?.split(" ")[0] ?? "Crop",
    areaAcres: Number(row.area_acres),
    enteredBigha: bigha,
    bighaFactor: Number(row.bigha_factor_used ?? DEFAULT_BIGHA_FACTOR),
    imageUrl: fieldImage,
    village: villageJoined,
  };
}

export async function syncFarmFieldsFromErp(customerId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { ok: false };

  const { data, error } = await supabase
    .from("fields")
    .select(
      "id, label, area_acres, entered_value, entered_unit, bigha_factor_used, crop_season, villages(name)",
    )
    .eq("customer_id", customerId)
    .order("label");

  if (error) {
    return { ok: false, error: humanizeSupabaseError(error.message) };
  }

  if (!data?.length) {
    return { ok: true };
  }

  const mapped = data.map((r) => mapField(r as unknown as FieldRow));
  useFarmStore.getState().replaceFieldsFromErp(mapped);
  return { ok: true };
}