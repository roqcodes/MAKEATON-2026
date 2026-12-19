import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { acresFromBigha, bighaFromAcres, DEFAULT_BIGHA_FACTOR } from "@/lib/field-units";
import { soybeanKharifStages, type CropStage } from "@/data/seed/lifecycle";
import { seedFields, seedSeasons } from "@/data/seed/fields";

export type FarmField = {
  id: string;
  label: string;
  cropName: string;
  areaAcres: number;
  enteredBigha: number;
  bighaFactor: number;
  imageUrl: string;
  village?: string;
  soilNote?: string;
  accessNote?: string;
};

export type CropSeason = {
  id: string;
  fieldId: string;
  title: string;
  crop: string;
  season: string;
  stages: CropStage[];
};

type FarmState = {
  fields: FarmField[];
  seasons: CropSeason[];
  addField: (input: Omit<FarmField, "id">) => string;
  updateField: (id: string, patch: Partial<FarmField>) => void;
  removeField: (id: string) => void;
  addSeason: (input: Omit<CropSeason, "id" | "stages"> & { stages?: CropStage[] }) => string;
  updateSeason: (id: string, patch: Partial<CropSeason>) => void;
  /** Replaces local fields when ERP sync returns rows (keeps seasons that still match ids). */
  replaceFieldsFromErp: (fields: FarmField[]) => void;
};

export function getActiveSeasonForField(
  seasons: CropSeason[],
  fieldId: string,
): CropSeason | undefined {
  return seasons.find((s) => s.fieldId === fieldId);
}

export function getCurrentStage(season?: CropSeason): CropStage | undefined {
  return season?.stages.find((s) => s.status === "current");
}

export const useFarmStore = create<FarmState>()(
  persist(
    (set, get) => ({
      fields: seedFields,
      seasons: seedSeasons,
      addField: (input) => {
        const id = `fld-${Date.now()}`;
        set({ fields: [...get().fields, { ...input, id }] });
        return id;
      },
      updateField: (id, patch) =>
        set({
          fields: get().fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        }),
      removeField: (id) =>
        set({
          fields: get().fields.filter((f) => f.id !== id),
          seasons: get().seasons.filter((s) => s.fieldId !== id),
        }),
      addSeason: (input) => {
        const id = `season-${Date.now()}`;
        const season: CropSeason = {
          id,
          fieldId: input.fieldId,
          title: input.title,
          crop: input.crop,
          season: input.season,
          stages: input.stages ?? soybeanKharifStages,
        };
        set({ seasons: [...get().seasons, season] });
        return id;
      },
      updateSeason: (id, patch) =>
        set({
          seasons: get().seasons.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }),
      replaceFieldsFromErp: (fields) => {
        const fieldIds = new Set(fields.map((f) => f.id));
        set({
          fields,
          seasons: get().seasons.filter((s) => fieldIds.has(s.fieldId)),
        });
      },
    }),
    {
      name: "agrigrid-farm",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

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