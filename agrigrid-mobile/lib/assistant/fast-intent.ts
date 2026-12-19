import type { AppLanguage } from "@/constants/i18n";
import type { CatalogItem } from "@/lib/types/catalog";
import type { FarmField } from "@/lib/types/farm";
import { nextBookingDates } from "@/lib/booking-schedule";
import { detectMentionedCategory, filterCatalogByCategory } from "@/lib/assistant/colloquial";
import type { ResolvedAssistantTurn } from "@/lib/assistant/resolve-booking-draft";
import { buildVoiceBookingDraft } from "@/lib/assistant/resolve-booking-draft";

function norm(s: string) {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

export function tryFastLocalIntent(input: {
  transcript: string;
  language: AppLanguage;
  fields: FarmField[];
  catalog: CatalogItem[];
}): ResolvedAssistantTurn | null {
  const text = norm(input.transcript);
  if (!text) return null;

  // 1. Check for quick category / options inquiry
  const cat = detectMentionedCategory(text);
  const isGenericInquiry =
    text.includes("kya kya") ||
    text.includes("list") ||
    text.includes("options") ||
    text.includes("rate") ||
    text.includes("machin") ||
    text.includes("उपलब्ध") ||
    text.includes("मशीन");

  // Check if any specific field is mentioned in the text
  const fieldHit = input.fields.find(
    (f) => text.includes(norm(f.label)) || norm(f.label).includes(text),
  );

  // If user only mentioned a category or asked for options without naming a field:
  if (cat && (!fieldHit || isGenericInquiry)) {
    const items = filterCatalogByCategory(input.catalog, cat);
    return buildVoiceBookingDraft({
      transcript: input.transcript,
      intent: { equipmentQuery: cat, fieldQuery: null },
      language: input.language,
      fields: input.fields,
      catalog: input.catalog,
    });
  }

  // 2. Try to match machine name directly from catalog
  const equipHit = input.catalog.find(
    (c) =>
      text.includes(norm(c.name)) ||
      text.includes(norm(c.category)) ||
      c.details.some((d) => text.includes(norm(d))),
  );

  if (!equipHit && !cat) {
    // Not a recognizable machine or category, let LLM handle or return null
    return null;
  }

  // 3. Extract date intent
  let preferredDateIso: string | null = null;
  const slots = nextBookingDates(7);
  if (text.includes("kal") || text.includes("कल") || text.includes("tomorrow") || text.includes("നാളെ")) {
    preferredDateIso = slots[0]?.iso ?? null;
  } else if (text.includes("aaj") || text.includes("आज") || text.includes("today") || text.includes("ഇന്ന്")) {
    preferredDateIso = new Date().toISOString().slice(0, 10);
  } else if (text.includes("parso") || text.includes("परसों") || text.includes("day after")) {
    preferredDateIso = slots[1]?.iso ?? null;
  }

  // 4. Extract time window intent
  let timeWindowId: "morning" | "afternoon" | "evening" | null = null;
  if (text.includes("subah") || text.includes("सुबह") || text.includes("morning") || text.includes("രാവിലെ")) {
    timeWindowId = "morning";
  } else if (
    text.includes("dophar") ||
    text.includes("दोपहर") ||
    text.includes("afternoon") ||
    text.includes("ഉച്ചയ്ക്ക്")
  ) {
    timeWindowId = "afternoon";
  } else if (
    text.includes("shaam") ||
    text.includes("शाम") ||
    text.includes("evening") ||
    text.includes("വൈകുന്നേരം")
  ) {
    timeWindowId = "evening";
  }

  // Build draft locally instantly
  return buildVoiceBookingDraft({
    transcript: input.transcript,
    intent: {
      equipmentQuery: equipHit?.name ?? cat ?? null,
      fieldQuery: fieldHit?.label ?? null,
      preferredDateIso,
      timeWindowId,
    },
    language: input.language,
    fields: input.fields,
    catalog: input.catalog,
  });
}
