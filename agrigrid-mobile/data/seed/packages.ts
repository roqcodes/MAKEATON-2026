/** Seasonal bundles (mobile product seed until ERP package tables ship). */

export type PackageLineItem = {
  title: string;
  period: string;
  amountInr: number;
  catalogCode?: string;
};

export type SeasonalPackage = {
  id: string;
  title: string;
  crop: string;
  savingsInr: number;
  lineItems: PackageLineItem[];
  listTotalInr: number;
  bundleTotalInr: number;
  groupDiscountInr: number;
  description: string;
};

export const seedPackages: SeasonalPackage[] = [
  {
    id: "pkg-soybean-kharif",
    title: "Soybean Season Bundle",
    crop: "Soybean",
    savingsInr: 2150,
    description: "Rotavator, seed drill, and combine for one Kharif season.",
    lineItems: [
      { title: "1. Rotavator", period: "Jun · Soil prep", amountInr: 3825, catalogCode: "TRACTOR_ROTAVATOR" },
      { title: "2. Seed Drill", period: "Jun · Sowing", amountInr: 5400, catalogCode: "SEED_DRILL" },
      { title: "3. Combine Harvester", period: "Oct · Harvesting", amountInr: 9450, catalogCode: "COMBINE" },
    ],
    listTotalInr: 18675,
    bundleTotalInr: 16525,
    groupDiscountInr: 450,
  },
  {
    id: "pkg-wheat-rabi",
    title: "Wheat Rabi Bundle",
    crop: "Wheat",
    savingsInr: 980,
    description: "Ploughing, sowing, and harvest support for Rabi wheat.",
    lineItems: [
      { title: "1. Rotavator", period: "Nov · Land prep", amountInr: 3200, catalogCode: "TRACTOR_ROTAVATOR" },
      { title: "2. Seed Drill", period: "Dec · Sowing", amountInr: 4440, catalogCode: "SEED_DRILL" },
    ],
    listTotalInr: 8640,
    bundleTotalInr: 7660,
    groupDiscountInr: 300,
  },
];

export function getPackage(id: string) {
  return seedPackages.find((p) => p.id === id);
}

export type PackageBookingPayload = {
  kind: "seasonal_package";
  packageId: string;
  seasonId?: string;
  fieldId?: string;
  villageGroupOptIn: boolean;
  estimatedTotalInr: number;
  lineItems: PackageLineItem[];
};