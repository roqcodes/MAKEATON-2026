import { jsonWithCors, optionsVoice } from "@/lib/server/voice/cors";
import { getSarvamClient, sarvamLanguageFromApp } from "@/lib/server/voice/sarvam";

export const runtime = "nodejs";

export function OPTIONS() {
  return optionsVoice();
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const language = String(form.get("language") ?? "en");
    const mode = String(form.get("mode") ?? "codemix");

    if (!(file instanceof Blob)) {
      return jsonWithCors({ ok: false, error: "file is required (multipart)." }, 400);
    }

    const client = getSarvamClient();
    const languageCode = sarvamLanguageFromApp(language);
    const buffer = Buffer.from(await file.arrayBuffer());
    const upload = new File([buffer], "recording.m4a", { type: file.type || "audio/mp4" });

    const response = await client.speechToText.transcribe({
      file: upload,
      model: "saaras:v4",
      mode: mode as "transcribe" | "codemix" | "translate",
      language_code: languageCode,
    });

    const transcript = response.transcript ?? "";

    return jsonWithCors({
      ok: true,
      data: { transcript: transcript.trim(), languageCode },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed.";
    return jsonWithCors({ ok: false, error: message }, 500);
  }
}