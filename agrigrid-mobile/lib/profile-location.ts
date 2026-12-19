import type { FarmerProfile } from "@/stores/useAppStore";

/** Short line under the home greeting (city + state when available). */
export function formatProfilePlace(profile: FarmerProfile | null | undefined): string {
  if (!profile?.address) return "";
  const { line1, cityName, stateName } = profile.address;
  if (cityName && stateName) return `${cityName}, ${stateName}`;
  if (cityName) return cityName;
  if (stateName) return stateName;
  return line1.trim();
}

/** Full address for account screen. */
export function formatProfileAddress(profile: FarmerProfile | null | undefined): string {
  if (!profile?.address) return "";
  const { line1, cityName, stateName } = profile.address;
  const parts = [line1.trim(), cityName, stateName].filter(Boolean);
  return parts.join(", ");
}