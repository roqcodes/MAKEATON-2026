export type FarmField = {
  id: string;
  label: string;
  cropName: string;
  areaAcres: number;
  enteredBigha: number;
  bighaFactor: number;
  imageUrl?: string;
  village?: string;
  soilNote?: string;
  accessNote?: string;
};

export type StageStatus = "completed" | "booked" | "current" | "upcoming";

export type CropStage = {
  id: string;
  title: string;
  subtitle: string;
  status: StageStatus;
  catalogEquipmentId?: string;
  priceHint?: string;
  targetDate?: string;
  bookingId?: string;
};

export type CropSeason = {
  id: string;
  fieldId: string;
  title: string;
  crop: string;
  season: string;
  status: "active" | "completed" | "archived";
  stages: CropStage[];
};