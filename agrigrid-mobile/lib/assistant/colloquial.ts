import type { AppLanguage } from "@/constants/i18n";
import type { VoiceBookingDraft } from "@/lib/assistant/demo-agent";

export function casualBookingLine(language: AppLanguage, draft: VoiceBookingDraft): string {
  const money = draft.estimatedTotalInr.toLocaleString("en-IN");
  if (language === "hi") {
    return `हाँ, ${draft.equipmentName} ${draft.fieldLabel} पे ${draft.dateLabel} ${draft.timeLabel} रख देता हूँ। करीब ₹${money} पड़ेगा। बुक कर दूँ?`;
  }
  if (language === "ml") {
    return `ശരി, ${draft.fieldLabel}-ൽ ${draft.equipmentName} ${draft.dateLabel} ${draft.timeLabel} വെക്കാം. ഏകദേശം ₹${money}. ബുക്ക് ചെയ്യട്ടെ?`;
  }
  return `Okay — ${draft.equipmentName} on ${draft.fieldLabel}, ${draft.dateLabel} ${draft.timeLabel}. About ₹${money}. Want me to book it?`;
}

export function casualMissed(language: AppLanguage): string {
  if (language === "hi") return "अरे, सुना नहीं। एक बार और बोलो।";
  if (language === "ml") return "ക്ഷമിക്കണം, കേട്ടില്ല. ഒന്നുകൂടി പറയൂ.";
  return "Sorry, I missed that. Say it once more?";
}

export function casualNoField(language: AppLanguage): string {
  if (language === "hi") return "कौन सा खेत है? नाम बोल दो, या पहले खेत जोड़ लो।";
  if (language === "ml") return "ഏത് വയൽ? പേര് പറയൂ, അല്ലെങ്കിൽ ആദ്യം വയൽ ചേർക്കൂ.";
  return "Which plot? Tell me the name, or add the field first.";
}

export function casualNoMachine(language: AppLanguage): string {
  if (language === "hi") return "वो मशीन यार्ड में नहीं दिख रही। कोई और बोलोगे?";
  if (language === "ml") return "ആ യന്ത്രം യാർഡിൽ കാണുന്നില്ല. വേറെ എന്തെങ്കിലും വേണോ?";
  return "That machine isn't on the yard list. Want a different one?";
}
