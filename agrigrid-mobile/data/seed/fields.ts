import { DEFAULT_BIGHA_FACTOR } from "@/lib/field-units";
import type { FarmField } from "@/stores/useFarmStore";
import type { CropSeason } from "@/stores/useFarmStore";
import { soybeanKharifStages } from "./lifecycle";
import { seedIds } from "./ids";

const fieldImage =
  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80";

/** Rajesh Patidar fields — mirrors `fields` rows in ERP seed. */
export const seedFields: FarmField[] = [
  {
    id: seedIds.fields.bicholiPlot,
    label: "Bicholi Plot",
    cropName: "Soybean",
    areaAcres: 4.5,
    enteredBigha: 7.2,
    bighaFactor: DEFAULT_BIGHA_FACTOR,
    imageUrl: fieldImage,
    village: "Bilawali, Indore",
    soilNote: "Black Cotton · Level terrain",
    accessNote: "East canal road gate",
  },
  {
    id: seedIds.fields.northField,
    label: "North Field",
    cropName: "Wheat",
    areaAcres: 3.7,
    enteredBigha: 6,
    bighaFactor: DEFAULT_BIGHA_FACTOR,
    imageUrl:
      "https://images.unsplash.com/photo-1574943329822-c94b9d563d75?w=800&q=80",
    village: "Bilawali, Indore",
    soilNote: "Loamy · Gentle slope",
    accessNote: "Main road frontage",
  },
];

export const seedSeasons: CropSeason[] = [
  {
    id: "season-soybean-bicholi",
    fieldId: seedIds.fields.bicholiPlot,
    title: "Soybean Kharif Plan",
    crop: "Soybean",
    season: "Kharif 2026",
    stages: soybeanKharifStages,
  },
];