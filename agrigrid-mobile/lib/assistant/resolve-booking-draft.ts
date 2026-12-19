import type { AppLanguage } from "@/constants/i18n";
import type { CatalogItem } from "@/lib/types/catalog";
import type { FarmField } from "@/lib/types/farm";
import { TIME_WINDOWS, nextBookingDates } from "@/lib/booking-schedule";
import {
  casualBookingLine,
  casualCategoryResponse,
  casualNoField,
  casualNoMachine,
  detectMentionedCategory,
  filterCatalogByCategory,
} from "@/lib/assistant/colloquial";
import type { VoiceBookingDraft } from "@/lib/assistant/demo-agent";

export type BookingIntentSlice = {
  equipmentQuery?: string | null;
  fieldQuery?: string | null;
  preferredDateIso?: string | null;
  timeWindowId?: string | null;
  needsClarification?: string | null;
  spokenSummary?: string | null;
};

function norm(s: string) {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function matchField(fields: FarmField[], query?: string | null): FarmField | undefined {
  if (!fields.length) return undefined;
  if (!query?.trim()) return undefined;
  const q = norm(query);
  return fields.find((f) => norm(f.label).includes(q) || q.includes(norm(f.label)));
}

function matchEquipment(catalog: CatalogItem[], query?: string | null): CatalogItem | undefined {
  if (!query?.trim()) return undefined;
  const available = catalog.filter((c) => c.available);
  const list = available.length ? available : catalog;
  if (!list.length) return undefined;
  const q = norm(query);
  return list.find(
    (c) => norm(c.name).includes(q) || q.includes(norm(c.name)) || norm(c.category).includes(q),
  );
}

function matchDate(iso?: string | null) {
  const slots = nextBookingDates(21);
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const hit = slots.find((s) => s.iso === iso);
    if (hit) return hit;
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) {
      return {
        id: iso,
        iso,
        label: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      };
    }
  }
  return slots[0];
}

function matchTimeWindow(id?: string | null) {
  return TIME_WINDOWS.find((w) => w.id === id) ?? TIME_WINDOWS[0];
}

export type ResolvedAssistantTurn = {
  draft?: VoiceBookingDraft;
  clarifying?: string;
  spokenSummary?: string;
  matchedItems?: CatalogItem[];
  isCategoryInquiry?: boolean;
};

export function buildVoiceBookingDraft(input: {
  transcript: string;
  intent: BookingIntentSlice;
  language: AppLanguage;
  fields: FarmField[];
  catalog: CatalogItem[];
}): ResolvedAssistantTurn {
  const detectedCategory = detectMentionedCategory(
    input.intent.equipmentQuery || input.transcript,
  );

  const matchedEquip =
    matchEquipment(input.catalog, input.intent.equipmentQuery) ||
    matchEquipment(input.catalog, input.transcript);

  const matchedFld =
    matchField(input.fields, input.intent.fieldQuery) ||
    matchField(input.fields, input.transcript);

  // Scenario 1: Farmer asked about category or generic options (e.g. "tractor", "options", "kya machine hai")
  // and has not specified a specific field to book on yet.
  if (detectedCategory && !matchedFld) {
    const items = filterCatalogByCategory(input.catalog, detectedCategory);
    return {
      isCategoryInquiry: true,
      matchedItems: items,
      clarifying: casualCategoryResponse(input.language, detectedCategory, items),
      spokenSummary: casualCategoryResponse(input.language, detectedCategory, items),
    };
  }

  // Scenario 2: Model specifically needed clarification
  if (input.intent.needsClarification?.trim() && !matchedEquip) {
    const items = detectedCategory
      ? filterCatalogByCategory(input.catalog, detectedCategory)
      : input.catalog.filter((c) => c.available).slice(0, 4);
    return {
      clarifying: input.intent.needsClarification.trim(),
      matchedItems: items,
    };
  }

  // Scenario 3: Equipment identified, but field is not selected
  if (matchedEquip && !matchedFld) {
    // If farmer has only 1 field, we can suggest that field directly!
    if (input.fields.length === 1) {
      const autoField = input.fields[0];
      const slot = matchDate(input.intent.preferredDateIso);
      const window = matchTimeWindow(input.intent.timeWindowId);
      const pricingUnit = matchedEquip.unit === "day" ? "day" : "acre";
      const estimatedTotalInr = Math.round(
        matchedEquip.unit === "day"
          ? matchedEquip.priceInr
          : matchedEquip.priceInr * autoField.areaAcres,
      );

      const draft: VoiceBookingDraft = {
        equipmentId: matchedEquip.id,
        equipmentName: matchedEquip.name,
        fieldId: autoField.id,
        fieldLabel: `${autoField.label} · ${autoField.areaAcres} Acres`,
        fieldAcres: autoField.areaAcres,
        dateLabel: slot?.label ?? "Tomorrow",
        timeLabel: window?.label ?? "Morning",
        preferredDateIso: slot?.iso ?? new Date().toISOString().slice(0, 10),
        preferredTimeWindow: window?.id ?? "morning",
        agreedRateInr: matchedEquip.priceInr,
        pricingUnit,
        estimatedTotalInr,
      };

      return {
        draft,
        matchedItems: [matchedEquip],
        spokenSummary: casualBookingLine(input.language, draft),
      };
    }

    // Otherwise, ask which field and present the chosen machine
    return {
      clarifying: casualNoField(input.language, matchedEquip.name),
      spokenSummary: casualNoField(input.language, matchedEquip.name),
      matchedItems: [matchedEquip],
    };
  }

  // Scenario 4: Field and equipment both matched (or fallback to first field if multiple fields exist and user explicitly said to book)
  const equip = matchedEquip ?? input.catalog.find((c) => c.available) ?? input.catalog[0];
  const field = matchedFld ?? input.fields[0];

  if (!field) {
    return { clarifying: casualNoField(input.language) };
  }
  if (!equip) {
    return { clarifying: casualNoMachine(input.language) };
  }

  const slot = matchDate(input.intent.preferredDateIso);
  const window = matchTimeWindow(input.intent.timeWindowId);
  const pricingUnit = equip.unit === "day" ? "day" : "acre";
  const estimatedTotalInr = Math.round(
    equip.unit === "day" ? equip.priceInr : equip.priceInr * field.areaAcres,
  );

  const draft: VoiceBookingDraft = {
    equipmentId: equip.id,
    equipmentName: equip.name,
    fieldId: field.id,
    fieldLabel: `${field.label} · ${field.areaAcres} Acres`,
    fieldAcres: field.areaAcres,
    dateLabel: slot?.label ?? "Tomorrow",
    timeLabel: window?.label ?? "Morning",
    preferredDateIso: slot?.iso ?? new Date().toISOString().slice(0, 10),
    preferredTimeWindow: window?.id ?? "morning",
    agreedRateInr: equip.priceInr,
    pricingUnit,
    estimatedTotalInr,
  };

  return {
    draft,
    matchedItems: [equip],
    spokenSummary:
      input.intent.spokenSummary?.trim() || casualBookingLine(input.language, draft),
  };
}
