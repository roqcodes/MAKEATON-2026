import { parseBookingIntent } from "../_shared/booking-intent.ts";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
  }

  try {
    const body = (await req.json()) as {
      transcript?: string;
      language?: string;
      fields?: { id: string; label: string; areaAcres: number }[];
      equipment?: { id: string; name: string; priceInr: number; unit: string }[];
    };

    const transcript = body.transcript?.trim();
    if (!transcript) {
      return jsonResponse({ ok: false, error: "transcript is required." }, 400);
    }

    const parsed = await parseBookingIntent({
      transcript,
      language: body.language ?? "en",
      todayIso: new Date().toISOString().slice(0, 10),
      fields: body.fields ?? [],
      equipment: body.equipment ?? [],
    });

    const { modelUsed, ...intent } = parsed;

    return jsonResponse({
      ok: true,
      data: { intent, modelUsed },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Intent parsing failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});