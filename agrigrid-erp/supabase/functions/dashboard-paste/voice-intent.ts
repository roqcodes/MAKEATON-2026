/** Paste entire file into Supabase Dashboard → Edge Functions → voice-intent → index.ts */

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

const FREE_ROUTER_MODEL = "openrouter/free";

async function openRouterChatCompletion(
  messages: { role: string; content: string }[],
): Promise<{ text: string; modelUsed: string | null }> {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: FREE_ROUTER_MODEL,
      messages,
      response_format: { type: "json_object" },
    }),
  });

  const payload = (await res.json()) as {
    error?: { message?: string };
    model?: string;
    choices?: { message?: { content?: string } }[];
  };
  if (!res.ok) throw new Error(`OpenRouter: ${payload.error?.message ?? res.statusText}`);
  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("OpenRouter returned empty completion.");
  return { text, modelUsed: payload.model ?? null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);

  try {
    const body = (await req.json()) as {
      transcript?: string;
      language?: string;
      fields?: { id: string; label: string; areaAcres: number }[];
      equipment?: { id: string; name: string; priceInr: number; unit: string }[];
    };

    const transcript = body.transcript?.trim();
    if (!transcript) return jsonResponse({ ok: false, error: "transcript is required." }, 400);

    const fieldLines = (body.fields ?? [])
      .map((f) => `- ${f.id}: ${f.label} (${f.areaAcres} acres)`)
      .join("\n");
    const equipLines = (body.equipment ?? []).map((e) => `- ${e.id}: ${e.name}`).join("\n");
    const todayIso = new Date().toISOString().slice(0, 10);
    const language = body.language ?? "en";

    const system = `You extract farm machinery booking intent for AgriGrid India.
Today is ${todayIso} (ISO date). UI language code: ${language}.
Known fields:
${fieldLines || "(none)"}
Available equipment:
${equipLines || "(none)"}
The farmer may send a short chat, including earlier turns. Use the latest Farmer line as the request.
needsClarification and spokenSummary must sound like a local yard helper on a phone call: short, spoken, colloquial. Hindi should be everyday Hindi, not textbook. English should be casual Indian English. Never use formal phrases like "kindly", "please be advised", or "your request has been processed".
Return ONLY valid JSON with keys:
equipmentQuery, fieldQuery, preferredDateIso (YYYY-MM-DD or null), timeWindowId (morning|afternoon|evening|null),
needsClarification (one short spoken question if a machine, field, or day is truly missing, else null), spokenSummary (one casual confirmation sentence in the user's language).`;

    const { text, modelUsed } = await openRouterChatCompletion([
      { role: "system", content: system },
      { role: "user", content: transcript },
    ]);

    const intent = JSON.parse(text) as Record<string, unknown>;

    return jsonResponse({
      ok: true,
      data: {
        intent: {
          equipmentQuery: typeof intent.equipmentQuery === "string" ? intent.equipmentQuery : null,
          fieldQuery: typeof intent.fieldQuery === "string" ? intent.fieldQuery : null,
          preferredDateIso: typeof intent.preferredDateIso === "string" ? intent.preferredDateIso : null,
          timeWindowId:
            intent.timeWindowId === "morning" ||
            intent.timeWindowId === "afternoon" ||
            intent.timeWindowId === "evening"
              ? intent.timeWindowId
              : null,
          needsClarification:
            typeof intent.needsClarification === "string" ? intent.needsClarification : null,
          spokenSummary: typeof intent.spokenSummary === "string" ? intent.spokenSummary : null,
        },
        modelUsed,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Intent parsing failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});