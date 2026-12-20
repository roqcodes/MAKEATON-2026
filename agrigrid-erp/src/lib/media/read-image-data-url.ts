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
    return readCompressedImageAsDataUrl(file);
  }
  return null;
}

/**
 * Resizes and JPEG-compresses photos (including 3–8 MB mobile camera captures)
 * so they fit cleanly under Next.js Server Action payload limits and upload fast
 * on field networks.
 */
export function readCompressedImageAsDataUrl(
  file: File,
  options?: { maxDimension?: number; quality?: number },
): Promise<string> {
  const maxDimension = options?.maxDimension ?? 1280;
  const quality = options?.quality ?? 0.78;

  if (!file.type.startsWith("image/")) {
    return Promise.reject(new Error("Choose an image file."));
  }
  if (file.size > 15_000_000) {
    return Promise.reject(new Error("Image is too large (max 15 MB)."));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const scale = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process image."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed);
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Could not compress image."));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      if (file.size <= MAX_BYTES) {
        readImageFileAsDataUrl(file).then(resolve).catch(reject);
      } else {
        reject(new Error("Could not load photo. Try another image format."));
      }
    };
    img.src = objectUrl;
  });
}