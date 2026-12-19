const SARVAM_BASE = "https://api.sarvam.ai";

export function requireSarvamKey(): string {
  const key = Deno.env.get("SARVAM_API_KEY");
  if (!key) throw new Error("SARVAM_API_KEY is not configured for Edge Functions.");
  return key;
}

export function sarvamLanguageFromApp(lang: string): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "ml") return "ml-IN";
  return "en-IN";
}

const ttsSpeaker: Record<string, string> = {
  "hi-IN": "aparna_hi_customer",
  "ml-IN": "simran_en_customer",
  "en-IN": "simran_en_customer",
};

export function defaultTtsSpeaker(languageCode: string): string {
  return ttsSpeaker[languageCode] ?? "simran_en_customer";
}

export async function sarvamTranscribe(input: {
  audio: Uint8Array;
  mimeType: string;
  languageCode: string;
  mode: string;
}): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([input.audio], { type: input.mimeType }), "recording.m4a");
  form.append("model", "saaras:v4");
  form.append("mode", input.mode);
  form.append("language_code", input.languageCode);

  const res = await fetch(`${SARVAM_BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": requireSarvamKey() },
    body: form,
  });

  const payload = (await res.json()) as { transcript?: string; error?: { message?: string } };
  if (!res.ok) {
    throw new Error(payload.error?.message ?? `Sarvam STT failed (${res.status})`);
  }
  return (payload.transcript ?? "").trim();
}

export async function sarvamSynthesize(input: {
  text: string;
  languageCode: string;
}): Promise<{ audioBase64: string; requestId: string | null }> {
  const res = await fetch(`${SARVAM_BASE}/text-to-speech`, {
    method: "POST",
    headers: {
      "api-subscription-key": requireSarvamKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: input.text,
      language_code: input.languageCode,
      model: "bulbul:v4-flash",
      speaker: defaultTtsSpeaker(input.languageCode),
    }),
  });

  const payload = (await res.json()) as {
    audios?: string[];
    request_id?: string;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(payload.error?.message ?? `Sarvam TTS failed (${res.status})`);
  }
  const audioBase64 = payload.audios?.[0];
  if (!audioBase64) throw new Error("Sarvam TTS returned no audio.");
  return { audioBase64, requestId: payload.request_id ?? null };
}