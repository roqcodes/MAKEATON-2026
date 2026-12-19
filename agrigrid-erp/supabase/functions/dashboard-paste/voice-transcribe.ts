/** Paste entire file into Supabase Dashboard → Edge Functions → voice-transcribe → index.ts */

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sarvamKey(): string {
  const key = Deno.env.get("SARVAM_API_KEY");
  if (!key) throw new Error("SARVAM_API_KEY is not configured.");
  return key;
}

function sarvamLanguageFromApp(lang: string): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "ml") return "ml-IN";
  return "en-IN";
}

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);

  try {
    const body = (await req.json()) as {
      audioBase64?: string;
      language?: string;
      mode?: string;
      mimeType?: string;
    };

    const audioBase64 = body.audioBase64?.trim();
    if (!audioBase64) return jsonResponse({ ok: false, error: "audioBase64 is required." }, 400);

    const languageCode = sarvamLanguageFromApp(body.language ?? "en");
    const form = new FormData();
    form.append(
      "file",
      new Blob([decodeBase64(audioBase64)], { type: body.mimeType ?? "audio/mp4" }),
      "recording.m4a",
    );
    form.append("model", "saaras:v4");
    form.append("mode", body.mode ?? "codemix");
    form.append("language_code", languageCode);

    const res = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": sarvamKey() },
      body: form,
    });

    const payload = (await res.json()) as { transcript?: string; error?: { message?: string } };
    if (!res.ok) throw new Error(payload.error?.message ?? `Sarvam STT failed (${res.status})`);

    return jsonResponse({
      ok: true,
      data: { transcript: (payload.transcript ?? "").trim(), languageCode },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});