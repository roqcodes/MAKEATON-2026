import { openRouterChatCompletion } from "./openrouter.ts";

export type BookingIntent = {
  equipmentQuery: string | null;
  fieldQuery: string | null;
  preferredDateIso: string | null;
  timeWindowId: "morning" | "afternoon" | "evening" | null;
  needsClarification: string | null;
  spokenSummary: string | null;
  isGeneralInquiry?: boolean;
};

function parseIntent(raw: unknown): BookingIntent {
  if (!raw || typeof raw !== "object") throw new Error("Intent model returned non-JSON output.");
  const o = raw as Record<string, unknown>;
  const tw = o.timeWindowId;
  const timeWindowId =
    tw === "morning" || tw === "afternoon" || tw === "evening" ? tw : tw === null ? null : null;
  return {
    equipmentQuery: typeof o.equipmentQuery === "string" ? o.equipmentQuery : null,
    fieldQuery: typeof o.fieldQuery === "string" ? o.fieldQuery : null,
    preferredDateIso: typeof o.preferredDateIso === "string" ? o.preferredDateIso : null,
    timeWindowId,
    needsClarification: typeof o.needsClarification === "string" ? o.needsClarification : null,
    spokenSummary: typeof o.spokenSummary === "string" ? o.spokenSummary : null,
    isGeneralInquiry: Boolean(o.isGeneralInquiry),
  };
}

export async function parseBookingIntent(input: {
  transcript: string;
  language: string;
  todayIso: string;
  fields: { id: string; label: string; areaAcres: number }[];
  equipment: { id: string; name: string; priceInr: number; unit: string }[];
}): Promise<BookingIntent & { modelUsed: string | null }> {
  const fieldLines = input.fields.map((f) => `- ${f.id}: ${f.label} (${f.areaAcres} acres)`).join("\n");
  const equipLines = input.equipment.map((e) => `- ${e.id}: ${e.name}`).join("\n");

  const system = `You extract farm machinery booking intent and conversation for AgriGrid Hub in India.
Today is ${input.todayIso} (ISO date). UI language code: ${input.language}.
Known fields:
${fieldLines || "(none)"}
Available equipment:
${equipLines || "(none)"}
The farmer may send a short chat turn, voice query, or just a machine category name (like "Tractor", "Rotavator", "Kya kya machine hai", or "Rate batao").
Be like a warm, helpful, colloquial yard manager at the hub.
If the farmer is just asking for a category or browsing options, set isGeneralInquiry: true, equipmentQuery to that category or machine, and give a friendly spokenSummary explaining availability.
Return ONLY valid JSON with keys:
equipmentQuery, fieldQuery, preferredDateIso (YYYY-MM-DD or null), timeWindowId (morning|afternoon|evening|null),
isGeneralInquiry (boolean),
needsClarification (one short colloquial spoken question if a machine, field, or day is missing for a booking, else null),
spokenSummary (one friendly, natural yard manager sentence in the user's language).`;

  const { text, modelUsed } = await openRouterChatCompletion([
    { role: "system", content: system },
    { role: "user", content: input.transcript },
  ]);

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Intent model returned non-JSON output.");
  }

  return { ...parseIntent(parsed), modelUsed };
}
