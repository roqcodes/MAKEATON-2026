import { File } from "expo-file-system";

import { useLiveBackend } from "@/constants/app-config";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { BookingIntentSlice } from "@/lib/assistant/resolve-booking-draft";
import type { CatalogItem } from "@/lib/types/catalog";
import type { FarmField } from "@/lib/types/farm";
import type { AppLanguage } from "@/constants/i18n";

/** Voice runs on Supabase Edge Functions (HTTPS) when live Supabase is enabled. */
export const isVoiceBackendConfigured = isSupabaseConfigured && useLiveBackend;

type VoiceEnvelope<T> = { ok: boolean; error?: string; data?: T };

async function invokeVoice<T>(
  name: string,
  body: Record<string, unknown>,
  timeoutMs = 6500,
): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`${name} timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  const invokePromise = supabase.functions.invoke(name, { body });

  const { data, error } = await Promise.race([invokePromise, timeoutPromise]);
  if (error) {
    throw new Error(error.message ?? `Edge function ${name} failed.`);
  }

  const envelope = data as VoiceEnvelope<T> | null;
  if (!envelope?.ok) {
    throw new Error(envelope?.error ?? `Edge function ${name} returned an error.`);
  }
  if (envelope.data === undefined) {
    throw new Error(`Edge function ${name} returned no data.`);
  }
  return envelope.data;
}

export async function fetchBookingIntent(input: {
  transcript: string;
  language: AppLanguage;
  fields: FarmField[];
  catalog: CatalogItem[];
}): Promise<{ intent: BookingIntentSlice; modelUsed: string | null }> {
  const data = await invokeVoice<{
    intent: BookingIntentSlice;
    modelUsed: string | null;
  }>(
    "voice-intent",
    {
      transcript: input.transcript,
      language: input.language,
      fields: input.fields.map((f) => ({
        id: f.id,
        label: f.label,
        areaAcres: f.areaAcres,
      })),
      equipment: input.catalog.map((c) => ({
        id: c.id,
        name: c.name,
        priceInr: c.priceInr,
        unit: c.unit,
      })),
    },
    5500, // 5.5s timeout for intent parsing
  );

  return { intent: data.intent, modelUsed: data.modelUsed };
}

async function readRecordingBase64(fileUri: string): Promise<string> {
  const file = new File(fileUri);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (file.exists) {
      return file.base64();
    }
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  throw new Error("Recording file was not saved. Hold the mic a little longer and try again.");
}

export async function transcribeVoiceRecording(input: {
  fileUri: string;
  language: AppLanguage;
}): Promise<string> {
  const audioBase64 = await readRecordingBase64(input.fileUri);

  const data = await invokeVoice<{ transcript: string }>(
    "voice-transcribe",
    {
      audioBase64,
      language: input.language,
      mode: "codemix",
      mimeType: "audio/mp4",
    },
    8000, // 8s timeout for audio transcription
  );

  return data.transcript;
}

export async function synthesizeSpeech(input: {
  text: string;
  language: AppLanguage;
}): Promise<string> {
  const data = await invokeVoice<{ audioBase64: string }>(
    "voice-synthesize",
    {
      text: input.text,
      language: input.language,
    },
    6000,
  );

  return data.audioBase64;
}
