import type { AppLanguage } from "@/constants/i18n";
import type { CatalogItem, EquipmentCategory } from "@/lib/types/catalog";
import type { VoiceBookingDraft } from "@/lib/assistant/demo-agent";

export type AssistantCategoryKey =
  | Exclude<EquipmentCategory, "all">
  | "rotavator"
  | "all";

const categoryAliases: Record<Exclude<AssistantCategoryKey, "all">, string[]> = {
  tractor: ["tractor", "ट्रैक्टर", "ट्रेक्टर", "ട്രാക്ടർ", "mahindra", "john deere", "swaraj", "50 hp"],
  rotavator: ["rotavator", "रोटावेटर", "रोटा", "റോട്ടവേറ്റർ", "shaktiman", "tiller", "जुताई"],
  seed_drill: ["seed drill", "सीड ड्रिल", "ड्रिल", "സീഡ് ഡ്രിൽ", "zero till", "बोवनी", "बुवाई"],
  harvester: ["harvester", "combine", "हार्वेस्टर", "कंबाइन", "ഹാർവെസ്റ്റർ", "कटाई"],
  sprayer: ["sprayer", "boom sprayer", "स्प्रेयर", "दवाई", "സ്പ്രേയർ", "छिड़काव"],
};

export function detectMentionedCategory(transcript: string): AssistantCategoryKey | null {
  const norm = transcript.toLowerCase().trim();

  if (
    norm.includes("all") ||
    norm.includes("sab") ||
    norm.includes("kya kya") ||
    norm.includes("list") ||
    norm.includes("options") ||
    norm.includes("machine") ||
    norm.includes("उपलब्ध") ||
    norm.includes("मशीन") ||
    norm.includes("ഓപ്ഷനുകൾ")
  ) {
    return "all";
  }

  for (const [cat, keywords] of Object.entries(categoryAliases)) {
    if (keywords.some((kw) => norm.includes(kw))) {
      return cat as AssistantCategoryKey;
    }
  }

  return null;
}

export function filterCatalogByCategory(
  catalog: CatalogItem[],
  category: AssistantCategoryKey | null,
): CatalogItem[] {
  if (!category || category === "all") {
    return catalog.filter((c) => c.available).slice(0, 6);
  }

  if (category === "rotavator") {
    const rotavators = catalog.filter(
      (c) =>
        c.name.toLowerCase().includes("rotavator") ||
        c.summary.toLowerCase().includes("rotavator") ||
        c.details.some((d) => d.toLowerCase().includes("rotavator")),
    );
    if (rotavators.length) return rotavators;
  }

  const matched = catalog.filter((c) => c.category === category && c.available);
  if (matched.length) return matched;
  return catalog.filter((c) => c.category === category);
}

export function casualCategoryResponse(
  language: AppLanguage,
  category: AssistantCategoryKey,
  items: CatalogItem[],
): string {
  const count = items.length;
  if (category === "all") {
    if (language === "hi") {
      return `राम-राम जी! हमारे यार्ड में ${count} तरह की मशीनें तैयार खड़ी हैं। आप नीचे से कोई भी मशीन चुन सकते हैं या बताइए किस काम के लिए चाहिए:`;
    }
    if (language === "ml") {
      return `നമസ്കാരം! യാർഡിൽ ${count} മെഷീനുകൾ ലഭ്യമാണ്. താഴെ നിന്ന് തിരഞ്ഞെടുക്കാം അല്ലെങ്കിൽ എന്താണ് ആവശ്യമെന്ന് പറയൂ:`;
    }
    return `Namaste! We have ${count} machines available right now at Indore Hub. Pick one below or tell me what work you need done:`;
  }

  const categoryNames: Record<string, { hi: string; ml: string; en: string }> = {
    tractor: { hi: "ट्रैक्टर", ml: "ട്രാക്ടറുകൾ", en: "tractors" },
    rotavator: { hi: "रोटावेटर", ml: "റോട്ടവേറ്ററുകൾ", en: "rotavators" },
    seed_drill: { hi: "सीड ड्रिल", ml: "സീഡ് ഡ്രില്ലുകൾ", en: "seed drills" },
    harvester: { hi: "कंबाइन हार्वेस्टर", ml: "ഹാർവെസ്റ്ററുകൾ", en: "harvesters" },
    sprayer: { hi: "स्प्रेयर", ml: "സ്പ്രേയറുകൾ", en: "sprayers" },
  };

  const name = categoryNames[category]?.[language] ?? category;

  if (language === "hi") {
    const firstRate = items[0] ? `₹${items[0].priceInr}/${items[0].unit === "day" ? "दिन" : "एकड़"}` : "";
    return `हाँ भैया, हमारे पास ${name} तैयार हैं${firstRate ? ` (${firstRate} से शुरू)` : ""}। कौन सा मॉडल चाहिए? खेत का नाम बताइए तो जोड़ दें।`;
  }
  if (language === "ml") {
    return `അതെ, യാർഡിൽ ${name} ലഭ്യമാണ്. താഴെ നിന്ന് തിരഞ്ഞെടുക്കാം, അല്ലെങ്കിൽ ഏത് വയലിനാണെന്ന് പറയൂ:`;
  }
  return `Yes bhaiya, we have ${name} ready at the hub. Which one fits your field? You can tap to select or tell me your plot:`;
}

export function casualBookingLine(language: AppLanguage, draft: VoiceBookingDraft): string {
  const money = draft.estimatedTotalInr.toLocaleString("en-IN");
  if (language === "hi") {
    return `हाँ जी! ${draft.equipmentName} आपके ${draft.fieldLabel} के लिए ${draft.dateLabel} ${draft.timeLabel} स्लॉट तय कर दिया है। करीब ₹${money} बनेगा। नीचे से बुकिंग कन्फर्म कर दें?`;
  }
  if (language === "ml") {
    return `ശരി, ${draft.fieldLabel}-ൽ ${draft.equipmentName} ${draft.dateLabel} ${draft.timeLabel} സ്ലോട്ടിൽ തയ്യാറാക്കി. ഏകദേശം ₹${money}. താഴെ സ്ഥിരീകരിക്കാം?`;
  }
  return `All set! We have queued ${draft.equipmentName} for ${draft.fieldLabel} on ${draft.dateLabel} (${draft.timeLabel}). Estimated total is ₹${money}. Shall I confirm this?`;
}

export function casualMissed(language: AppLanguage): string {
  if (language === "hi") return "अरे, आवाज़ साफ़ नहीं आई। एक बार दोबारा बोल दीजिए।";
  if (language === "ml") return "ക്ഷമിക്കണം, വ്യക്തമായി കേട്ടില്ല. ഒന്നുകൂടി പറയൂ.";
  return "Sorry, I couldn't catch that clearly. Could you please say that again?";
}

export function casualNoField(language: AppLanguage, machineName?: string): string {
  if (language === "hi") {
    return machineName
      ? `${machineName} बिल्कुल मिल जाएगा! कौन से खेत में काम करवाना है? खेत का नाम बताइए।`
      : "मशीन तैयार है! कौन से खेत के लिए चाहिए? नाम बोल दीजिए।";
  }
  if (language === "ml") {
    return "ഏത് വയലിനാണ് ഇത് വേണ്ടത്? വയലിന്റെ പേര് പറയൂ.";
  }
  return machineName
    ? `${machineName} is ready! Which plot should we book it for? Tell me the field name.`
    : "Which field would you like this for? Please share the plot name.";
}

export function casualNoMachine(language: AppLanguage): string {
  if (language === "hi") return "यह मशीन अभी यार्ड में उपलब्ध नहीं है। क्या रोटावेटर या ट्रैक्टर चलेगा?";
  if (language === "ml") return "ആ യന്ത്രം ഇപ്പോൾ ലഭ്യമല്ല. വേറെ ഏതെങ്കിലും വേണോ?";
  return "That specific machinery isn't available in the yard right now. Would you like a tractor or rotavator instead?";
}

export function casualGreeting(language: AppLanguage, farmerName?: string): string {
  const namePart = farmerName ? ` ${farmerName} जी` : " जी";
  if (language === "hi") {
    return `राम-राम${namePart}! आज खेत के लिए क्या काम करवाना है? रोटावेटर, ट्रैक्टर या हार्वेस्टर, जो भी चाहिए बस बोल दीजिए।`;
  }
  if (language === "ml") {
    return `നമസ്കാരം${namePart}! ഇന്ന് കൃഷിക്ക് എന്ത് മെഷീനാണ് വേണ്ടത്? പറയൂ, സഹായിക്കാം.`;
  }
  return `Namaste${namePart}! How can I help with your fields today? Ask for rotavators, tractors, harvesters, or check available machines.`;
}
