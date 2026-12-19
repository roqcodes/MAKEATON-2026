import type { AppLanguage } from "@/constants/i18n";
import type { FarmerProfile } from "@/stores/useAppStore";
import type { FarmField } from "@/lib/types/farm";
import type { CatalogItem } from "@/lib/types/catalog";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";
import {
  fetchBookingIntent,
  isVoiceBackendConfigured,
  transcribeVoiceRecording,
} from "@/lib/api/voice";
import { casualBookingLine, casualGreeting, casualMissed } from "@/lib/assistant/colloquial";
import { buildVoiceBookingDraft } from "@/lib/assistant/resolve-booking-draft";
import { tryFastLocalIntent } from "@/lib/assistant/fast-intent";
import type { AssistantPhase, VoiceBookingDraft } from "@/lib/assistant/demo-agent";
import { runVoiceFlow as runDemoVoiceFlow, getStaticPhase } from "@/lib/assistant/demo-agent";

export type { AssistantPhase, VoiceBookingDraft };
export { getStaticPhase };

type AgentContext = {
  language: AppLanguage;
  profile: FarmerProfile | null;
  fields: FarmField[];
};

export type AgentResult = {
  phase: AssistantPhase;
  primary: string;
  secondary: string;
  badge: string;
  reply: string;
  transcript?: string;
  bookingDraft?: VoiceBookingDraft;
  matchedItems?: CatalogItem[];
  isCategoryInquiry?: boolean;
};

type ChatTurn = { role: "user" | "assistant"; text: string };

let catalogCache: { at: number; items: Awaited<ReturnType<typeof fetchEquipmentCatalog>>["items"] } | null =
  null;

export async function loadAssistantCatalog() {
  if (catalogCache && Date.now() - catalogCache.at < 180_000) return catalogCache.items;
  const fleet = await fetchEquipmentCatalog();
  catalogCache = { at: Date.now(), items: fleet.items };
  return fleet.items;
}

function styledTranscript(transcript: string, language: AppLanguage, history: ChatTurn[]) {
  const prior = history
    .slice(-4)
    .map((turn) => `${turn.role === "user" ? "Farmer" : "Yard Helper"}: ${turn.text}`)
    .join("\n");
  const tone =
    language === "hi"
      ? "तुम एग्रीग्रिड इंदौर यार्ड के देसी, मददगार यार्ड मैनेजर हो। जवाब छोटे, सीधे और बोलचाल की हिंदी में दो। अगर किसान केवल मशीन का नाम (जैसे 'ट्रैक्टर' या 'रोटावेटर') ले तो उपलब्ध मशीनें और रेट बताओ। किताबी भाषा मत बोलो।"
      : language === "ml"
        ? "നിങ്ങൾ അഗ്രിഗ്രിഡ് യാർഡ് സഹായിയാണ്. മറുപടി ചെറുതും സാധാരണ സംസാരഭാഷയിലും നൽകുക."
        : "You are the friendly, helpful yard manager at AgriGrid Indore Hub. Keep answers concise, natural, and colloquial Indian English. If user mentions a category, explain what models and rates are available.";
  return `${tone}\n${prior ? `${prior}\n` : ""}Farmer: ${transcript}`;
}

const badgePrepared = {
  en: "Booking Prepared",
  hi: "बुकिंग तैयार",
  ml: "ബുക്കിംഗ് തയ്യാർ",
} as const;

const badgeOptions = {
  en: "Yard Machinery",
  hi: "यार्ड मशीनें",
  ml: "മെഷീനുകൾ",
} as const;

const badgeClarify = {
  en: "Details Needed",
  hi: "जानकारी चाहिए",
  ml: "കൂടുതൽ വിവരം",
} as const;

export async function runVoiceFlow(
  ctx: AgentContext,
  userPhrase?: string,
  audioUri?: string,
  history: ChatTurn[] = [],
  onTranscriptReady?: (transcript: string) => void,
): Promise<AgentResult> {
  if (!isVoiceBackendConfigured) {
    const demo = await runDemoVoiceFlow(ctx, userPhrase);
    const items = await loadAssistantCatalog();
    return {
      ...demo,
      reply: demo.bookingDraft
        ? casualBookingLine(ctx.language, demo.bookingDraft)
        : demo.primary || demo.secondary,
      transcript: userPhrase?.trim(),
      matchedItems: items.slice(0, 3),
    };
  }

  try {
    let transcript = userPhrase?.trim() ?? "";
    if (!transcript && audioUri) {
      transcript = await transcribeVoiceRecording({ fileUri: audioUri, language: ctx.language });
      if (transcript && onTranscriptReady) {
        onTranscriptReady(transcript);
      }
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

    const items = await loadAssistantCatalog();

    // Fast-path: Check local pattern parser first! (0 ms latency for category queries or standard bookings)
    const fastResolved = tryFastLocalIntent({
      transcript,
      language: ctx.language,
      fields: ctx.fields,
      catalog: items,
    });

    if (fastResolved) {
      if (fastResolved.isCategoryInquiry && fastResolved.matchedItems?.length) {
        const reply =
          fastResolved.spokenSummary ||
          fastResolved.clarifying ||
          casualGreeting(ctx.language, ctx.profile?.name);
        return {
          phase: "clarifying",
          badge: badgeOptions[ctx.language] ?? badgeOptions.en,
          primary: transcript,
          secondary: reply,
          reply,
          transcript,
          matchedItems: fastResolved.matchedItems,
          isCategoryInquiry: true,
        };
      }

      if (fastResolved.draft) {
        const draft = fastResolved.draft;
        const reply = fastResolved.spokenSummary || casualBookingLine(ctx.language, draft);
        return {
          phase: "prepared",
          badge: badgePrepared[ctx.language] ?? badgePrepared.en,
          primary: transcript,
          secondary: reply,
          reply,
          transcript,
          bookingDraft: draft,
          matchedItems: fastResolved.matchedItems,
        };
      }

      if (fastResolved.clarifying) {
        return {
          phase: "clarifying",
          badge: badgeClarify[ctx.language] ?? badgeClarify.en,
          primary: fastResolved.clarifying,
          secondary: transcript,
          reply: fastResolved.clarifying,
          transcript,
          matchedItems: fastResolved.matchedItems,
        };
      }
    }

    // Secondary path: Call LLM with timeout protection
    let intentResult = null;
    try {
      intentResult = await fetchBookingIntent({
        transcript: styledTranscript(transcript, ctx.language, history),
        language: ctx.language,
        fields: ctx.fields,
        catalog: items,
      });
    } catch {
      // If edge function or LLM took too long or timed out, gracefully resolve locally
    }

    const intent = intentResult?.intent ?? { equipmentQuery: null, fieldQuery: null };
    const resolved = buildVoiceBookingDraft({
      transcript,
      intent,
      language: ctx.language,
      fields: ctx.fields,
      catalog: items,
    });

    if (resolved.isCategoryInquiry && resolved.matchedItems?.length) {
      const reply =
        resolved.spokenSummary || resolved.clarifying || casualGreeting(ctx.language, ctx.profile?.name);
      return {
        phase: "clarifying",
        badge: badgeOptions[ctx.language] ?? badgeOptions.en,
        primary: transcript,
        secondary: reply,
        reply,
        transcript,
        matchedItems: resolved.matchedItems,
        isCategoryInquiry: true,
      };
    }

    if (resolved.clarifying && !resolved.draft) {
      return {
        phase: "clarifying",
        badge: badgeClarify[ctx.language] ?? badgeClarify.en,
        primary: resolved.clarifying,
        secondary: transcript,
        reply: resolved.clarifying,
        transcript,
        matchedItems: resolved.matchedItems,
      };
    }

    const draft = resolved.draft!;
    const reply = resolved.spokenSummary || casualBookingLine(ctx.language, draft);

    return {
      phase: "prepared",
      badge: badgePrepared[ctx.language] ?? badgePrepared.en,
      primary: transcript,
      secondary: reply,
      reply,
      transcript,
      bookingDraft: draft,
      matchedItems: resolved.matchedItems,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice assistant error";
    const reply =
      ctx.language === "hi"
        ? `अरे भैया, एक मिनट रुकिए। ${message}`
        : ctx.language === "ml"
          ? `ക്ഷമിക്കണം, ഇപ്പോൾ കഴിഞ്ഞില്ല. ${message}`
          : `Sorry bhaiya, couldn't finish that. ${message}`;
    return {
      phase: "error",
      badge: ctx.language === "hi" ? "त्रुटि" : "Error",
      primary: reply,
      secondary: "",
      reply,
    };
  }
}
