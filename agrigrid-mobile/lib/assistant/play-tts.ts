import { createAudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";

let activePlayer: ReturnType<typeof createAudioPlayer> | null = null;

export async function playBase64Wav(base64: string) {
  if (activePlayer) {
    activePlayer.remove();
    activePlayer = null;
  }
  const file = new File(Paths.cache, "assistant-tts.wav");
  await file.write(base64, { encoding: "base64" });
  activePlayer = createAudioPlayer(file.uri);
  activePlayer.play();
}

export function stopAssistantAudio() {
  if (activePlayer) {
    activePlayer.pause();
    activePlayer.remove();
    activePlayer = null;
  }
}