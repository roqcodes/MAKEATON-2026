/**
 * First Sarvam API smoke test — Bulbul TTS (assistant confirmation line).
 * Run: npm run sarvam:ping
 */
import { writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { SarvamAIClient } from "sarvamai";

const apiKey = process.env.SARVAM_API_KEY;
if (!apiKey) {
  console.error("Missing SARVAM_API_KEY. Add it to agrigrid-mobile/.env");
  process.exit(1);
}

const client = new SarvamAIClient({ apiSubscriptionKey: apiKey });

const text =
  "बिचोली प्लॉट के लिए कल सुबह रोटावेटर बुक कर दूँ? अनुमानित लागत पाँच हज़ार रुपये है।";

const response = await client.textToSpeech.convert({
  text,
  language_code: "hi-IN",
  model: "bulbul:v4-flash",
  speaker: "aparna_hi_customer",
});

const audio = Buffer.from(response.audios[0], "base64");
const outPath = join(dirname(fileURLToPath(import.meta.url)), "sarvam-first-tts.wav");
writeFileSync(outPath, audio);

console.log("Sarvam TTS OK");
console.log("request_id:", response.request_id);
console.log("audio_bytes:", audio.length);
console.log("saved:", outPath);