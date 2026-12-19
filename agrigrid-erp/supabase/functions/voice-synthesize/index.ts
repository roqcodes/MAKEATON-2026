import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { sarvamLanguageFromApp, sarvamSynthesize } from "../_shared/sarvam.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
  }

  try {
    const body = (await req.json()) as { text?: string; language?: string };
    const text = body.text?.trim();
    if (!text || text.length > 2500) {
      return jsonResponse({ ok: false, error: "text is required (max 2500 chars)." }, 400);
    }

    const languageCode = sarvamLanguageFromApp(body.language ?? "en");
    const { audioBase64, requestId } = await sarvamSynthesize({ text, languageCode });

    return jsonResponse({
      ok: true,
      data: { audioBase64, requestId, languageCode },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Speech synthesis failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});