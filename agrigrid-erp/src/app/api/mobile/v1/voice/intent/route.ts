import { parseBookingIntent } from "@/lib/server/voice/parse-booking-intent";
import { jsonWithCors, optionsVoice } from "@/lib/server/voice/cors";

export const runtime = "nodejs";

export function OPTIONS() {
  return optionsVoice();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      transcript?: string;
      language?: string;
      fields?: { id: string; label: string; areaAcres: number }[];
      equipment?: { id: string; name: string; priceInr: number; unit: string }[];
    };

    const transcript = body.transcript?.trim();
    if (!transcript) {
      return jsonWithCors({ ok: false, error: "transcript is required." }, 400);
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const intent = await parseBookingIntent({
      transcript,
      language: body.language ?? "en",
      todayIso,
      fields: body.fields ?? [],
      equipment: body.equipment ?? [],
    });

    return jsonWithCors({
      ok: true,
      data: {
        intent: {
          equipmentQuery: intent.equipmentQuery,
          fieldQuery: intent.fieldQuery,
          preferredDateIso: intent.preferredDateIso,
          timeWindowId: intent.timeWindowId,
          needsClarification: intent.needsClarification,
          spokenSummary: intent.spokenSummary,
        },
        modelUsed: intent.modelUsed,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Intent parsing failed.";
    return jsonWithCors({ ok: false, error: message }, 500);
  }
}