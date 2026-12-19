import { seedIds } from "./ids";

export type StageStatus = "completed" | "booked" | "current" | "upcoming";

export type CropStage = {
  id: string;
  title: string;
  subtitle: string;
  status: StageStatus;
  catalogEquipmentId?: string;
  priceHint?: string;
};

export const soybeanKharifStages: CropStage[] = [
  {
    id: "st-1",
    title: "1. Land prep (Rotavator)",
    subtitle: "Booked for 20 Jun",
    status: "booked",
    catalogEquipmentId: seedIds.catalog.tractorRotavator,
    priceHint: "₹1000 / hr",
  },
  {
    id: "st-2",
    title: "2. Seed Drill Sowing",
    subtitle: "23–26 Jun · ₹900 / acre",
    status: "current",
    catalogEquipmentId: seedIds.catalog.seedDrill,
    priceHint: "₹900 / acre",
  },
  {
    id: "st-3",
    title: "3. Crop spray (Small Tools)",
    subtitle: "Mid July · ₹300 / day",
    status: "upcoming",
    catalogEquipmentId: seedIds.catalog.smallTools,
  },
  {
    id: "st-4",
    title: "4. Harvest (Combine)",
    subtitle: "Early Oct · ₹2000 / acre",
    status: "upcoming",
    catalogEquipmentId: seedIds.catalog.combine,
    priceHint: "₹2000 / acre",
  },
];