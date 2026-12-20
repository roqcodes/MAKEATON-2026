import { SarvamAI, SarvamAIClient } from "sarvamai";

export function getSarvamClient(): SarvamAIClient {
  const key = process.env.SARVAM_API_KEY;
  if (!key) {
    throw new Error("SARVAM_API_KEY is not configured on the server.");
  }
  return new SarvamAIClient({ apiSubscriptionKey: key });
}

export type SarvamLanguageCode = "en-IN" | "hi-IN" | "ml-IN";

export function sarvamLanguageFromApp(lang: string): SarvamLanguageCode {
  if (lang === "hi") return "hi-IN";
  if (lang === "ml") return "ml-IN";
  return "en-IN";
}

const ttsSpeaker: Record<SarvamLanguageCode, SarvamAI.TextToSpeechSpeaker> = {
  "hi-IN": SarvamAI.TextToSpeechSpeaker.AparnaHiCustomer,
  "ml-IN": SarvamAI.TextToSpeechSpeaker.SimranEnCustomer,
  "en-IN": SarvamAI.TextToSpeechSpeaker.SimranEnCustomer,
};

export function defaultTtsSpeaker(code: SarvamLanguageCode): SarvamAI.TextToSpeechSpeaker {
  return ttsSpeaker[code];
}