export function resolveAssetImageFields(row: {
  image_url?: string | null;
  image_data_url?: string | null;
}): { imageUrl?: string; imageDataUrl?: string } {
  const url = row.image_url?.trim();
  const data = row.image_data_url?.trim();
  if (url && /^https?:\/\//i.test(url)) return { imageUrl: url };
  if (data && /^https?:\/\//i.test(data)) return { imageUrl: data };
  if (data?.startsWith("data:image/")) return { imageDataUrl: data };
  return {};
}