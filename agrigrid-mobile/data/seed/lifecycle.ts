export type StageStatus = "completed" | "booked" | "current" | "upcoming";

export type CropStage = {
  id: string;
  title: string;
  subtitle: string;
  status: StageStatus;
  catalogEquipmentId?: string;
  priceHint?: string;
};

/** Checklist template for a new season. Equipment links come from the live catalogue. */
export const soybeanKharifStages: CropStage[] = [
  {
    id: "st-1",
    title: "1. Land prep",
    subtitle: "Rotavator",
    status: "upcoming",
  },
  {
    id: "st-2",
    title: "2. Sowing",
    subtitle: "Seed drill",
    status: "upcoming",
  },
  {
    id: "st-3",
    title: "3. Crop spray",
    subtitle: "Sprayer",
    status: "upcoming",
  },
  {
    id: "st-4",
    title: "4. Harvest",
    subtitle: "Combine",
    status: "upcoming",
  },
];
