import { z } from "zod";
import type { TextToSpeechSpeaker } from "sarvamai";

import { jsonWithCors, optionsVoice } from "@/lib/server/voice/cors";
import {
  defaultTtsSpeaker,
  getSarvamClient,
  sarvamLanguageFromApp,
} from "@/lib/server/voice/sarvam";

export const runtime = "nodejs";

const bodySchema = z.object({
  text: z.string().min(1).max(2500),
  language: z.string().optional(),
});

export function OPTIONS() {
  return optionsVoice();
}

export async function POST(request: Request) {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonWithCors({ ok: false, error: "Invalid body." }, 400);
    }

    const languageCode = sarvamLanguageFromApp(parsed.data.language ?? "en");
    const client = getSarvamClient();
    const response = await client.textToSpeech.convert({
      text: parsed.data.text,
      language_code: languageCode,
      model: "bulbul:v4-flash",
      speaker: defaultTtsSpeaker(languageCode) as TextToSpeechSpeaker,
    });

    const audioBase64 = response.audios?.[0];
    if (!audioBase64) {
      return jsonWithCors({ ok: false, error: "TTS returned no audio." }, 500);
    }

    return jsonWithCors({
      ok: true,
      data: {
        audioBase64,
        requestId: response.request_id,
        languageCode,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Speech synthesis failed.";
    return jsonWithCors({ ok: false, error: message }, 500);
  }
}