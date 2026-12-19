/** Paste entire file into Supabase Dashboard → Edge Functions → voice-synthesize → index.ts */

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

const ttsSpeaker: Record<string, string> = {
  "hi-IN": "aparna_hi_customer",
  "ml-IN": "simran_en_customer",
  "en-IN": "simran_en_customer",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);

  try {
    const body = (await req.json()) as { text?: string; language?: string };
    const text = body.text?.trim();
    if (!text || text.length > 2500) {
      return jsonResponse({ ok: false, error: "text is required (max 2500 chars)." }, 400);
    }

    const languageCode = sarvamLanguageFromApp(body.language ?? "en");
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "api-subscription-key": sarvamKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        language_code: languageCode,
        model: "bulbul:v4-flash",
        speaker: ttsSpeaker[languageCode] ?? "simran_en_customer",
      }),
    });

    const payload = (await res.json()) as {
      audios?: string[];
      request_id?: string;
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(payload.error?.message ?? `Sarvam TTS failed (${res.status})`);
    const audioBase64 = payload.audios?.[0];
    if (!audioBase64) throw new Error("Sarvam TTS returned no audio.");

    return jsonResponse({
      ok: true,
      data: { audioBase64, requestId: payload.request_id ?? null, languageCode },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Speech synthesis failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});