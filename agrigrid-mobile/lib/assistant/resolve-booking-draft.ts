import type { AppLanguage } from "@/constants/i18n";
import type { CatalogItem } from "@/lib/types/catalog";
import type { FarmField } from "@/lib/types/farm";
import { TIME_WINDOWS, nextBookingDates } from "@/lib/booking-schedule";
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
  if (!query?.trim()) return fields[0];
  const q = norm(query);
  return (
    fields.find((f) => norm(f.label).includes(q) || q.includes(norm(f.label))) ?? fields[0]
  );
}

function matchEquipment(catalog: CatalogItem[], query?: string | null): CatalogItem | undefined {
  const available = catalog.filter((c) => c.available);
  const list = available.length ? available : catalog;
  if (!list.length) return undefined;
  if (!query?.trim()) return list[0];
  const q = norm(query);
  return (
    list.find(
      (c) => norm(c.name).includes(q) || q.includes(norm(c.name)) || norm(c.category).includes(q),
    ) ?? list[0]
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

export function buildVoiceBookingDraft(input: {
  transcript: string;
  intent: BookingIntentSlice;
  language: AppLanguage;
  fields: FarmField[];
  catalog: CatalogItem[];
}): { draft?: VoiceBookingDraft; clarifying?: string; spokenSummary?: string } {
  if (input.intent.needsClarification?.trim()) {
    return { clarifying: input.intent.needsClarification.trim() };
  }

  const field = matchField(input.fields, input.intent.fieldQuery);
  const equip = matchEquipment(input.catalog, input.intent.equipmentQuery);
  if (!field) {
    return {
      clarifying:
        input.language === "hi"
          ? "कौन सा खेत? पहले मेरे खेत में प्लॉट जोड़ें।"
          : input.language === "ml"
            ? "ഏത് വയൽ? ആദ്യം എന്റെ കൃഷിയിടത്തിൽ വയൽ ചേർക്കുക."
            : "Which field? Add a plot under My Farm first.",
    };
  }
  if (!equip) {
    return {
      clarifying:
        input.language === "hi"
          ? "यार्ड में अभी कोई मशीन उपलब्ध नहीं।"
          : "No machines from your yard are listed yet.",
    };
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
    spokenSummary:
      input.intent.spokenSummary?.trim() ||
      `${equip.name} for ${field.label} · ${draft.dateLabel} · Est. ₹${estimatedTotalInr.toLocaleString("en-IN")}`,
  };
}