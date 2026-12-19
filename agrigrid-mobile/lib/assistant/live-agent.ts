import type { AppLanguage } from "@/constants/i18n";
import type { FarmerProfile } from "@/stores/useAppStore";
import type { FarmField } from "@/lib/types/farm";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";
import {
  fetchBookingIntent,
  isVoiceBackendConfigured,
  synthesizeSpeech,
  transcribeVoiceRecording,
} from "@/lib/api/voice";
import { buildVoiceBookingDraft } from "@/lib/assistant/resolve-booking-draft";
import type { AssistantPhase, VoiceBookingDraft } from "@/lib/assistant/demo-agent";
import { runVoiceFlow as runDemoVoiceFlow, getStaticPhase } from "@/lib/assistant/demo-agent";

export type { AssistantPhase, VoiceBookingDraft };
export { getStaticPhase };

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
  speechAudioBase64?: string;
};

const badgePrepared = {
  en: "Booking request prepared",
  hi: "बुकिंग तैयार",
  ml: "ബുക്കിംഗ് തയ്യാർ",
} as const;

const badgeClarify = {
  en: "Need a detail",
  hi: "जानकारी चाहिए",
  ml: "കൂടുതൽ വിവരം",
} as const;

export async function runVoiceFlow(
  ctx: AgentContext,
  userPhrase?: string,
  audioUri?: string,
): Promise<AgentResult> {
  if (!isVoiceBackendConfigured) {
    return runDemoVoiceFlow(ctx, userPhrase);
  }

  try {
    let transcript = userPhrase?.trim() ?? "";
    if (!transcript && audioUri) {
      transcript = await transcribeVoiceRecording({ fileUri: audioUri, language: ctx.language });
    }
    if (!transcript) {
      return {
        phase: "clarifying",
        badge: badgeClarify[ctx.language] ?? badgeClarify.en,
        primary:
          ctx.language === "hi"
            ? "कृपया फिर से बोलें।"
            : ctx.language === "ml"
              ? "ദയവായി വീണ്ടും പറയുക."
              : "Please say that again.",
        secondary: "",
      };
    }

    const fleet = await fetchEquipmentCatalog();
    const { intent } = await fetchBookingIntent({
      transcript,
      language: ctx.language,
      fields: ctx.fields,
      catalog: fleet.items,
    });

    const resolved = buildVoiceBookingDraft({
      transcript,
      intent,
      language: ctx.language,
      fields: ctx.fields,
      catalog: fleet.items,
    });

    if (resolved.clarifying) {
      return {
        phase: "clarifying",
        badge: badgeClarify[ctx.language] ?? badgeClarify.en,
        primary: resolved.clarifying,
        secondary: `“${transcript}”`,
      };
    }

    const draft = resolved.draft!;
    const summary =
      resolved.spokenSummary ??
      `${draft.equipmentName} · ${draft.dateLabel} · ₹${draft.estimatedTotalInr.toLocaleString("en-IN")}`;

    let speechAudioBase64: string | undefined;
    try {
      speechAudioBase64 = await synthesizeSpeech({ text: summary, language: ctx.language });
    } catch {
      // TTS optional if credits/network fail; UI still shows text.
    }

    return {
      phase: "prepared",
      badge: badgePrepared[ctx.language] ?? badgePrepared.en,
      primary: `“${transcript}”`,
      secondary: summary,
      bookingDraft: draft,
      speechAudioBase64,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice assistant failed.";
    return {
      phase: "error",
      badge: ctx.language === "hi" ? "त्रुटि" : "Error",
      primary: message,
      secondary:
        ctx.language === "hi"
          ? "Supabase फ़ंक्शन और API कुंजी जाँचें।"
          : "Check Supabase edge functions and API secrets.",
    };
  }
}