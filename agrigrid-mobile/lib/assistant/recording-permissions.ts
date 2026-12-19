import { Alert, Linking, Platform } from "react-native";
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from "expo-audio";

export type RecordingPermissionResult = {
  granted: boolean;
  canAskAgain: boolean;
};

/** Returns current mic access; prompts the system dialog only when not already granted. */
export async function ensureRecordingPermissionsAsync(): Promise<RecordingPermissionResult> {
  const current = await getRecordingPermissionsAsync();
  if (current.granted) {
    return { granted: true, canAskAgain: true };
  }

  const requested = await requestRecordingPermissionsAsync();
  return {
    granted: requested.granted,
    canAskAgain: requested.canAskAgain ?? true,
  };
}

export function promptOpenMicrophoneSettings(): void {
  const open = () => {
    void Linking.openSettings();
  };

  if (Platform.OS === "web") return;

  Alert.alert(
    "Microphone access",
    "Enable microphone access in Settings to use voice booking.",
    [
      { text: "Not now", style: "cancel" },
      { text: "Open Settings", onPress: open },
    ],
  );
}