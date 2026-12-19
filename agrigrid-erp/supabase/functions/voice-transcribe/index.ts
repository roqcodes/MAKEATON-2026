import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { sarvamLanguageFromApp, sarvamTranscribe } from "../_shared/sarvam.ts";

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
  }

  try {
    const body = (await req.json()) as {
      audioBase64?: string;
      language?: string;
      mode?: string;
      mimeType?: string;
    };

    const audioBase64 = body.audioBase64?.trim();
    if (!audioBase64) {
      return jsonResponse({ ok: false, error: "audioBase64 is required." }, 400);
    }

    const languageCode = sarvamLanguageFromApp(body.language ?? "en");
    const transcript = await sarvamTranscribe({
      audio: decodeBase64(audioBase64),
      mimeType: body.mimeType ?? "audio/mp4",
      languageCode,
      mode: body.mode ?? "codemix",
    });

    return jsonResponse({
      ok: true,
      data: { transcript, languageCode },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});