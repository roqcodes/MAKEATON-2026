import { DEFAULT_BIGHA_FACTOR } from "@/lib/field-units";
import type { FarmField } from "@/lib/types/farm";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";
import { organizationId } from "@/constants/app-config";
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
  soil_note: string | null;
  access_note: string | null;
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
    soilNote: row.soil_note ?? undefined,
    accessNote: row.access_note ?? undefined,
  };
}

const fieldSelect =
  "id, label, area_acres, entered_value, entered_unit, bigha_factor_used, crop_season, soil_note, access_note, villages(name)";

export async function fetchFarmFields(customerId: string): Promise<{
  fields: FarmField[];
  error?: string;
}> {
  if (!useLiveBackend || !supabase) return { fields: [], error: "Supabase is not configured" };
  const { data, error } = await supabase
    .from("fields")
    .select(fieldSelect)
    .eq("customer_id", customerId)
    .order("label");
  if (error) return { fields: [], error: humanizeSupabaseError(error.message) };
  return { fields: (data ?? []).map((r) => mapField(r as unknown as FieldRow)) };
}

export async function syncFarmFieldsFromErp(customerId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const { error } = await fetchFarmFields(customerId);
  if (error) return { ok: false, error };
  return { ok: true };
}

export async function createFieldInErp(input: {
  customerId: string;
  label: string;
  cropName: string;
  areaAcres: number;
  enteredBigha: number;
  bighaFactor: number;
  village?: string;
  soilNote?: string;
  accessNote?: string;
}): Promise<{ id?: string; error?: string }> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };

  const { data, error } = await supabase
    .from("fields")
    .insert({
      organization_id: organizationId,
      customer_id: input.customerId,
      label: input.label,
      area_acres: input.areaAcres,
      entered_unit: "bigha",
      entered_value: input.enteredBigha,
      bigha_factor_used: input.bighaFactor,
      crop_season: input.cropName,
      soil_note: input.soilNote ?? null,
      access_note: input.accessNote ?? null,
    })
    .select("id")
    .single();

  if (error) return { error: humanizeSupabaseError(error.message) };
  return { id: data.id as string };
}

export async function updateFieldInErp(
  id: string,
  patch: {
    label: string;
    cropName: string;
    areaAcres: number;
    enteredBigha: number;
    bighaFactor: number;
    soilNote?: string;
    accessNote?: string;
  },
): Promise<{ error?: string }> {
  if (!useLiveBackend || !supabase) return { error: "Supabase is not configured" };
  const { error } = await supabase
    .from("fields")
    .update({
      label: patch.label,
      area_acres: patch.areaAcres,
      entered_value: patch.enteredBigha,
      bigha_factor_used: patch.bighaFactor,
      crop_season: patch.cropName,
      soil_note: patch.soilNote ?? null,
      access_note: patch.accessNote ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: humanizeSupabaseError(error.message) };
  return {};
}

export async function deleteFieldInErp(fieldId: string): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const { count, error: countErr } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("field_id", fieldId)
    .in("status", ["draft", "quoted", "confirmed", "queued", "scheduled", "in_service"]);
  if (countErr) return { error: humanizeSupabaseError(countErr.message) };
  if ((count ?? 0) > 0) {
    return { error: "This field has active bookings. Cancel them before deleting." };
  }
  const { error } = await supabase.from("fields").delete().eq("id", fieldId);
  if (error) return { error: humanizeSupabaseError(error.message) };
  return {};
}