import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { File, Paths } from "expo-file-system";

let activePlayer: ReturnType<typeof createAudioPlayer> | null = null;

export async function playBase64Wav(base64: string) {
  stopAssistantAudio();
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
    shouldRouteThroughEarpiece: false,
    interruptionMode: "doNotMix",
    shouldPlayInBackground: false,
  });

  const clean = base64.replace(/\s/g, "").replace(/^data:audio\/[a-z0-9.+-]+;base64,/i, "");
  const file = new File(Paths.cache, `assistant-tts-${Date.now()}.wav`);
  file.create({ overwrite: true });
  await file.write(clean, { encoding: "base64" });

  activePlayer = createAudioPlayer(file.uri);
  activePlayer.play();
}

export function stopAssistantAudio() {
  if (!activePlayer) return;
  activePlayer.pause();
  activePlayer.remove();
  activePlayer = null;
}
