export type { PackageLineItem, SeasonalPackage } from "@/lib/types/package";

import type { SeasonalPackage } from "@/lib/types/package";

export const seedPackages: SeasonalPackage[] = [];

export function getPackage(_id: string) {
  return undefined;
}

export type PackageBookingPayload = {
  kind: "seasonal_package";
  packageId: string;
  seasonId?: string;
  fieldId?: string;
  villageGroupOptIn: boolean;
  estimatedTotalInr: number;
};