import type { AppLanguage } from "@/constants/i18n";
import type { FarmerProfile } from "@/stores/useAppStore";
import type { FarmField } from "@/lib/types/farm";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";
import {
  fetchBookingIntent,
  isVoiceBackendConfigured,
  transcribeVoiceRecording,
} from "@/lib/api/voice";
import { casualBookingLine, casualMissed } from "@/lib/assistant/colloquial";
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
  reply: string;
  transcript?: string;
  bookingDraft?: VoiceBookingDraft;
};

type ChatTurn = { role: "user" | "assistant"; text: string };

let catalogCache: { at: number; items: Awaited<ReturnType<typeof fetchEquipmentCatalog>>["items"] } | null =
  null;

async function loadCatalog() {
  if (catalogCache && Date.now() - catalogCache.at < 120_000) return catalogCache.items;
  const fleet = await fetchEquipmentCatalog();
  catalogCache = { at: Date.now(), items: fleet.items };
  return fleet.items;
}

function styledTranscript(transcript: string, language: AppLanguage, history: ChatTurn[]) {
  const prior = history
    .slice(-6)
    .map((turn) => `${turn.role === "user" ? "Farmer" : "Helper"}: ${turn.text}`)
    .join("\n");
  const tone =
    language === "hi"
      ? "जवाब छोटे और बोलचाल के हिंदी में दो, जैसे यार्ड वाला फोन पर बात कर रहा हो। किताबी भाषा मत लिखो।"
      : language === "ml"
        ? "മറുപടി ചെറുതും സംസാര ഭാഷയിലും ആക്കുക. ഔപചാരിക ഭാഷ വേണ്ട."
        : "Answer in short casual spoken English, like a yard helper on a phone call. Not formal.";
  return `${tone}\n${prior ? `${prior}\n` : ""}Farmer: ${transcript}`;
}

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
  history: ChatTurn[] = [],
): Promise<AgentResult> {
  if (!isVoiceBackendConfigured) {
    const demo = await runDemoVoiceFlow(ctx, userPhrase);
    return {
      ...demo,
      reply: demo.bookingDraft
        ? casualBookingLine(ctx.language, demo.bookingDraft)
        : demo.primary || demo.secondary,
      transcript: userPhrase?.trim(),
    };
  }

  try {
    let transcript = userPhrase?.trim() ?? "";
    if (!transcript && audioUri) {
      transcript = await transcribeVoiceRecording({ fileUri: audioUri, language: ctx.language });
    }
    if (!transcript) {
      const reply = casualMissed(ctx.language);
      return {
        phase: "clarifying",
        badge: badgeClarify[ctx.language] ?? badgeClarify.en,
        primary: reply,
        secondary: "",
        reply,
      };
    }

    const items = await loadCatalog();
    const { intent } = await fetchBookingIntent({
      transcript: styledTranscript(transcript, ctx.language, history),
      language: ctx.language,
      fields: ctx.fields,
      catalog: items,
    });

    const resolved = buildVoiceBookingDraft({
      transcript,
      intent,
      language: ctx.language,
      fields: ctx.fields,
      catalog: items,
    });

    if (resolved.clarifying) {
      return {
        phase: "clarifying",
        badge: badgeClarify[ctx.language] ?? badgeClarify.en,
        primary: resolved.clarifying,
        secondary: transcript,
        reply: resolved.clarifying,
        transcript,
      };
    }

    const draft = resolved.draft!;
    const reply = casualBookingLine(ctx.language, draft);

    return {
      phase: "prepared",
      badge: badgePrepared[ctx.language] ?? badgePrepared.en,
      primary: transcript,
      secondary: reply,
      reply,
      transcript,
      bookingDraft: draft,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice assistant failed.";
    const reply =
      ctx.language === "hi"
        ? `अरे, अभी नहीं हो पाया। ${message}`
        : ctx.language === "ml"
          ? `ഇപ്പോൾ ആയില്ല. ${message}`
          : `Couldn't do that just now. ${message}`;
    return {
      phase: "error",
      badge: ctx.language === "hi" ? "त्रुटि" : "Error",
      primary: reply,
      secondary: "",
      reply,
    };
  }
}