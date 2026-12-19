import type { SupabaseClient } from "@supabase/supabase-js";

export type StorageBucket = "asset-images" | "customer-photos" | "employee-avatars";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

type ParsedDataUrl = {
  contentType: string;
  ext: string;
  bytes: Uint8Array;
};

function parseImageDataUrl(dataUrl: string): ParsedDataUrl | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const contentType = match[1].toLowerCase();
  const ext = MIME_TO_EXT[contentType] ?? "bin";
  const base64 = match[2].replace(/\s+/g, "");
  return {
    contentType,
    ext,
    bytes: new Uint8Array(Buffer.from(base64, "base64")),
  };
}

export type UploadImageResult = {
  path: string | null;
  publicUrl: string | null;
  error: string | null;
};

/**
 * Uploads a base64 `data:image/...` string to Supabase Storage and returns its
 * storage path and public URL. If an `http(s)://` URL is passed, it is returned
 * unchanged without re-uploading.
 */
export async function uploadImageDataUrl(params: {
  supabase: SupabaseClient;
  bucket: StorageBucket;
  folder: string;
  fileName: string;
  value?: string | null;
}): Promise<UploadImageResult> {
  const raw = params.value?.trim();
  if (!raw) return { path: null, publicUrl: null, error: null };

  if (/^https?:\/\//i.test(raw)) {
    return { path: null, publicUrl: raw, error: null };
  }

  const parsed = parseImageDataUrl(raw);
  if (!parsed) {
    return { path: null, publicUrl: null, error: "Invalid image data URL." };
  }

  const cleanFolder = params.folder.replace(/^\/+|\/+$/g, "");
  const cleanName = params.fileName.replace(/^\/+|\/+$/g, "");
  const path = `${cleanFolder}/${cleanName}.${parsed.ext}`;

  const { error } = await params.supabase.storage
    .from(params.bucket)
    .upload(path, parsed.bytes, {
      contentType: parsed.contentType,
      upsert: true,
    });

  if (error) {
    return { path: null, publicUrl: null, error: error.message };
  }

  const { data } = params.supabase.storage.from(params.bucket).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl, error: null };
}
