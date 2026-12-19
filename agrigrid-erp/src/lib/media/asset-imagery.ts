import type { MachineCategory } from "@/lib/domain/status";

/** Curated Unsplash photo IDs — agricultural machinery, consistent crop style */
const PHOTOS: Record<MachineCategory | "implement" | "default", string> = {
  tractor:
    "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
  combine:
    "https://images.unsplash.com/photo-1592982538147-9af62a69b5a0?auto=format&fit=crop&w=800&q=80",
  straw_reaper:
    "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80",
  implement:
    "https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80",
  default:
    "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=800&q=80",
};

export function machineryImageUrl(category: MachineCategory): string {
  return PHOTOS[category] ?? PHOTOS.default;
}

export function implementImageUrl(): string {
  return PHOTOS.implement;
}

/** Stable variation per asset id so grid cards do not look identical */
export function machineryImageUrlForId(
  category: MachineCategory,
  id: string,
  customDataUrl?: string | null,
  customUrl?: string | null,
): string {
  const trimmedUrl = customUrl?.trim();
  const trimmedData = customDataUrl?.trim();
  const http = trimmedUrl || (trimmedData && /^https?:\/\//i.test(trimmedData) ? trimmedData : null);
  if (http) return http;
  if (trimmedData?.startsWith("data:image/")) return trimmedData;
  const base = machineryImageUrl(category);
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}sig=${encodeURIComponent(id.slice(0, 8))}`;
}

export function toolImageUrl(
  customDataUrl?: string | null,
  customUrl?: string | null,
): string {
  const trimmedUrl = customUrl?.trim();
  const trimmedData = customDataUrl?.trim();
  const http = trimmedUrl || (trimmedData && /^https?:\/\//i.test(trimmedData) ? trimmedData : null);
  if (http) return http;
  if (trimmedData?.startsWith("data:image/")) return trimmedData;
  return machineryImageUrl("tractor");
}