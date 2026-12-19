import type { CropSeason, CropStage, FarmField } from "@/lib/types/farm";
import { DEFAULT_BIGHA_FACTOR, acresFromBigha } from "@/lib/field-units";

/** For forms: user enters bigha, we compute acres. */
export function fieldFromBighaInput(
  label: string,
  cropName: string,
  bigha: number,
  extras?: Partial<FarmField>,
): Omit<FarmField, "id"> {
  const areaAcres = acresFromBigha(bigha);
  return {
    label,
    cropName,
    areaAcres,
    enteredBigha: bigha,
    bighaFactor: DEFAULT_BIGHA_FACTOR,
    imageUrl:
      extras?.imageUrl ??
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80",
    village: extras?.village,
    soilNote: extras?.soilNote,
    accessNote: extras?.accessNote,
  };
}

export function fieldFromAcreInput(
  label: string,
  cropName: string,
  acres: number,
  bighaFactor: number,
  extras?: Partial<FarmField>,
): Omit<FarmField, "id"> {
  const enteredBigha = acres / bighaFactor;
  return {
    label,
    cropName,
    areaAcres: acres,
    enteredBigha,
    bighaFactor,
    imageUrl:
      extras?.imageUrl ??
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80",
    village: extras?.village,
    soilNote: extras?.soilNote,
    accessNote: extras?.accessNote,
  };
}

export function getActiveSeasonForField(
  seasons: CropSeason[],
  fieldId: string,
): CropSeason | undefined {
  return seasons.find((s) => s.fieldId === fieldId && s.status === "active");
}

export function getCurrentStage(season?: CropSeason): CropStage | undefined {
  return season?.stages.find((s) => s.status === "current");
}

export function seasonProgress(season: CropSeason): number {
  const total = season.stages.length;
  if (!total) return 0;
  const done = season.stages.filter((s) => s.status === "completed" || s.status === "booked").length;
  return Math.round((done / total) * 100);
}