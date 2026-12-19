const PATCHED_FALLBACK_URLS = new Set([
  "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
]);

export function resolveAssetImageFields(row: {
  image_url?: string | null;
  image_data_url?: string | null;
}): { imageUrl?: string; imageDataUrl?: string } {
  const url = row.image_url?.trim();
  const data = row.image_data_url?.trim();
  const isPatchedFallback = Boolean(url && PATCHED_FALLBACK_URLS.has(url));

  // If a real pasted URL/photo exists on image_data_url, do not let the bulk
  // fallback URL from patch-tractor-image-urls.sql hide it.
  if (url && /^https?:\/\//i.test(url) && !(isPatchedFallback && data)) {
    return { imageUrl: url };
  }
  if (data && /^https?:\/\//i.test(data)) return { imageUrl: data };
  if (data?.startsWith("data:image/")) return { imageDataUrl: data };
  if (url && /^https?:\/\//i.test(url)) return { imageUrl: url };
  return {};
}