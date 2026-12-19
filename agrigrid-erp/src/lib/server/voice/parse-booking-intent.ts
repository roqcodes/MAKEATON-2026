import { z } from "zod";

import { openRouterChatCompletion } from "@/lib/server/voice/openrouter";

const intentSchema = z.object({
  equipmentQuery: z.string().nullable(),
  fieldQuery: z.string().nullable(),
  preferredDateIso: z.string().nullable(),
  timeWindowId: z.enum(["morning", "afternoon", "evening"]).nullable(),
  needsClarification: z.string().nullable(),
  spokenSummary: z.string().nullable(),
});

export type ParsedBookingIntent = z.infer<typeof intentSchema>;

type FieldRef = { id: string; label: string; areaAcres: number };
type EquipmentRef = { id: string; name: string; priceInr: number; unit: string };

export async function parseBookingIntent(input: {
  transcript: string;
  language: string;
  todayIso: string;
  fields: FieldRef[];
  equipment: EquipmentRef[];
}): Promise<ParsedBookingIntent & { modelUsed: string | null }> {
  const fieldLines = input.fields.map((f) => `- ${f.id}: ${f.label} (${f.areaAcres} acres)`).join("\n");
  const equipLines = input.equipment.map((e) => `- ${e.id}: ${e.name}`).join("\n");

  const system = `You extract farm machinery booking intent for AgriGrid India.
Today is ${input.todayIso} (ISO date). UI language code: ${input.language}.
Known fields:
${fieldLines || "(none)"}
Available equipment:
${equipLines || "(none)"}
Return ONLY valid JSON with keys:
equipmentQuery, fieldQuery, preferredDateIso (YYYY-MM-DD or null), timeWindowId (morning|afternoon|evening|null),
needsClarification (short question if critical info missing, else null), spokenSummary (one short confirmation sentence in the user's language).`;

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

  const intent = intentSchema.parse(parsed);
  return { ...intent, modelUsed };
}