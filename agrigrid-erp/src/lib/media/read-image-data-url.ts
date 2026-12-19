/** Raw file cap; base64 grows ~33%. Keeps typical payloads under server action limits. */
const MAX_BYTES = 900_000;

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Choose an image file."));
      return;
    }
    if (file.size > MAX_BYTES) {
      reject(new Error("Image must be under 900 KB."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

export async function readClipboardImageAsDataUrl(
  items: DataTransferItemList | undefined,
): Promise<string | null> {
  if (!items) return null;
  for (const item of items) {
    if (!item.type.startsWith("image/")) continue;
    const file = item.getAsFile();
    if (!file) continue;
    return readImageFileAsDataUrl(file);
  }
  return null;
}