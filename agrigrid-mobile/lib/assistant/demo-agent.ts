import type { AppLanguage } from "@/constants/i18n";
import type { FarmerProfile } from "@/stores/useAppStore";
import type { FarmField } from "@/lib/types/farm";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";
import { TIME_WINDOWS, nextBookingDates } from "@/lib/booking-schedule";

export type AssistantPhase =
  | "ready"
  | "listening"
  | "processing"
  | "speaking"
  | "prepared"
  | "clarifying"
  | "offline"
  | "error";

export type VoiceBookingDraft = {
  equipmentName: string;
  equipmentId: string;
  fieldLabel: string;
  fieldId: string;
  fieldAcres: number;
  dateLabel: string;
  timeLabel: string;
  preferredDateIso: string;
  preferredTimeWindow: string;
  estimatedTotalInr: number;
  pricingUnit: string;
  agreedRateInr: number;
};

type AgentContext = {
  language: AppLanguage;
  profile: FarmerProfile | null;
  fields: FarmField[];
};

type AgentResult = {
  phase: AssistantPhase;
  primary: string;
  secondary: string;
  badge: string;
  bookingDraft?: VoiceBookingDraft;
};

const copy = {
  ready: {
    en: {
      badge: "Ready — Tap mic or speak",
      primary: "How can I help with your farm today?",
      secondary: 'Try: "Book a rotavator for Bicholi plot tomorrow morning."',
    },
    hi: {
      badge: "तैयार — माइक दबाएँ",
      primary: "आज खेत के लिए क्या मदद चाहिए?",
      secondary: 'बोलें: "बिचोली प्लॉट के लिए कल सुबह रोटावेटर बुक करो।"',
    },
    ml: {
      badge: "തയ്യാർ — മൈക്ക് അമർത്തുക",
      primary: "ഇന്ന് കൃഷിക്ക് എന്ത് സഹായം വേണം?",
      secondary: 'പറയുക: "നാളെ രാവിലെ ബിച്ചോളി പ്ലോട്ടിന് റോട്ടവേറ്റർ ബുക്ക് ചെയ്യുക."',
    },
  },
  listening: {
    en: { badge: "Listening…", primary: "", secondary: "Speak naturally in Hindi, Malayalam, or English." },
    hi: { badge: "सुन रहा हूँ…", primary: "", secondary: "हिंदी, मलयालम या अंग्रेज़ी में बोलें।" },
    ml: { badge: "കേൾക്കുന്നു…", primary: "", secondary: "മലയാളം, ഹിന്ദി അല്ലെങ്കിൽ ഇംഗ്ലീഷിൽ സംസാരിക്കുക." },
  },
  processing: {
    en: {
      badge: "Checking Indore Hub…",
      primary: "Understanding your request…",
      secondary: "Matching machines with your fields.",
    },
    hi: {
      badge: "इंदौर हब जाँच…",
      primary: "अनुरोध समझ रहे हैं…",
      secondary: "खेतों के साथ मशीन मिलान।",
    },
    ml: {
      badge: "ഇൻഡോർ ഹബ് പരിശോധിക്കുന്നു…",
      primary: "അഭ്യർത്ഥന മനസ്സിലാക്കുന്നു…",
      secondary: "വയലുകൾക്ക് യന്ത്രം പൊരുത്തപ്പെടുത്തുന്നു.",
    },
  },
};

export async function runVoiceFlow(
  ctx: AgentContext,
  userPhrase?: string,
): Promise<AgentResult> {
  const field =
    ctx.fields.find((f) => f.label.toLowerCase().includes("bicholi")) ??
    ctx.fields[0];

  const phrase =
    userPhrase ??
    (ctx.language === "hi"
      ? "परसों सुबह बिचोली प्लॉट के लिए सीड ड्रिल चाहिए।"
      : ctx.language === "ml"
        ? "24 ജൂൺ രാവിലെ ബിച്ചോളി പ്ലോട്ടിന് സീഡ് ഡ്രിൽ വേണം."
        : "Seed drill for Bicholi plot morning of 24 June.");

  if (!field) {
    return {
      phase: "clarifying",
      badge: ctx.language === "hi" ? "खेत चुनें" : ctx.language === "ml" ? "വയൽ തിരഞ്ഞെടുക്കുക" : "Which field?",
      primary: ctx.language === "hi" ? "कौन सा खेत?" : ctx.language === "ml" ? "ഏത് വയൽ?" : "Which plot is this for?",
      secondary:
        ctx.language === "hi"
          ? "पहले मेरे खेत में खेत जोड़ें।"
          : ctx.language === "ml"
            ? "ആദ്യം എന്റെ കൃഷിയിടത്തിൽ വയൽ ചേർക്കുക."
            : "Add a field under My Farm first.",
    };
  }

  const fleet = await fetchEquipmentCatalog();
  const pick = fleet.items.find((i) => i.available) ?? fleet.items[0];
  if (!pick) {
    return {
      phase: "clarifying",
      badge: ctx.language === "hi" ? "फ्लीट खाली" : "Fleet empty",
      primary:
        ctx.language === "hi"
          ? "यार्ड में अभी कोई मशीन नहीं दिख रही।"
          : "No machines from your yard are listed yet.",
      secondary:
        ctx.language === "hi"
          ? "एडमिन में फ्लीट जोड़ें, फिर यहाँ बुक करें।"
          : "Add fleet in the admin panel, then book here.",
    };
  }
  const slot = nextBookingDates(1)[0];
  const morning = TIME_WINDOWS[0];
  const bookingDraft: VoiceBookingDraft = {
    equipmentId: pick.id,
    equipmentName: pick.name,
    fieldId: field.id,
    fieldLabel: `${field.label} · ${field.areaAcres} Acres`,
    fieldAcres: field.areaAcres,
    dateLabel: slot?.label ?? "Tomorrow",
    timeLabel: morning?.label ?? "Morning",
    preferredDateIso: slot?.iso ?? new Date().toISOString().slice(0, 10),
    preferredTimeWindow: morning?.id ?? "morning",
    agreedRateInr: pick.priceInr,
    pricingUnit: pick.unit === "day" ? "day" : "acre",
    estimatedTotalInr: Math.round(
      pick.unit === "day" ? pick.priceInr : pick.priceInr * field.areaAcres,
    ),
  };

  if (ctx.language === "ml") {
    return {
      phase: "prepared",
      badge: "ബുക്കിംഗ് തയ്യാർ",
      primary: `“${phrase}”`,
      secondary: `${field.label} (${field.areaAcres} ഏക്കർ) · 24 ജൂൺ രാവിലെ · ഏകദേശം ₹${bookingDraft.estimatedTotalInr.toLocaleString("en-IN")}`,
      bookingDraft,
    };
  }

  if (ctx.language === "hi") {
    return {
      phase: "prepared",
      badge: "बुकिंग तैयार",
      primary: `“${phrase}”`,
      secondary: `बिचोली प्लॉट (${field.areaAcres} एकड़) · 24 जून सुबह · अनुमान ₹${bookingDraft.estimatedTotalInr.toLocaleString("en-IN")}`,
      bookingDraft,
    };
  }

  return {
    phase: "prepared",
    badge: "Booking request prepared",
    primary: `"${phrase}"`,
    secondary: `Zero-Till Seed Drill for ${field.label} (${field.areaAcres} Acres) on 24 June morning · Est. ₹${bookingDraft.estimatedTotalInr.toLocaleString("en-IN")}`,
    bookingDraft,
  };
}

export function getStaticPhase(
  phase: AssistantPhase,
  lang: AppLanguage,
): Pick<AgentResult, "phase" | "badge" | "primary" | "secondary"> {
  if (phase === "ready") return { phase, ...copy.ready[lang] };
  if (phase === "listening") {
    const c = copy.listening[lang];
    return { phase, ...c, primary: c.primary || (lang === "hi" ? "…" : "…") };
  }
  if (phase === "processing") return { phase, ...copy.processing[lang] };
  return {
    phase,
    badge: phase,
    primary: "",
    secondary: "",
  };
}