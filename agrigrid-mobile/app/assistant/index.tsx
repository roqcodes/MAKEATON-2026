import { useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import {
  X,
  Keyboard,
  Mic,
  Headphones,
  Languages,
} from "lucide-react-native";
import { AppText, IconButton } from "@/components/ui";
import { VoiceOrb } from "@/components/assistant/VoiceOrb";
import { useAssistantStore } from "@/stores/useAssistantStore";
import { useAppStore } from "@/stores/useAppStore";
import { useFields } from "@/hooks/useFields";
import {
  getStaticPhase,
  runVoiceFlow,
  type AssistantPhase,
} from "@/lib/assistant/voice-agent";
import { assistantColors } from "@/constants/assistant-theme";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import type { AppLanguage } from "@/constants/i18n";
import { languageNativeName, nextFunctionalLanguage } from "@/constants/languages";
import { playBase64Wav, stopAssistantAudio } from "@/lib/assistant/play-tts";
import { isVoiceBackendConfigured } from "@/lib/api/voice";
import {
  ensureRecordingPermissionsAsync,
  promptOpenMicrophoneSettings,
} from "@/lib/assistant/recording-permissions";

const useLiveVoice = isVoiceBackendConfigured;

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const language = useAppStore((s) => s.language);
  const profile = useAppStore((s) => s.profile);
  const { fields } = useFields();

  const phase = useAssistantStore((s) => s.phase);
  const badge = useAssistantStore((s) => s.badge);
  const primary = useAssistantStore((s) => s.primary);
  const secondary = useAssistantStore((s) => s.secondary);
  const textMode = useAssistantStore((s) => s.textMode);
  const setPresentation = useAssistantStore((s) => s.setPresentation);
  const setTextMode = useAssistantStore((s) => s.setTextMode);
  const reset = useAssistantStore((s) => s.reset);

  const [textInput, setTextInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const applyPhase = useCallback(
    (p: AssistantPhase, lang: AppLanguage = language) => {
      const base = getStaticPhase(p, lang);
      setPresentation({
        phase: p,
        badge: base.badge,
        primary: base.primary,
        secondary: base.secondary,
      });
    },
    [language, setPresentation],
  );

  useEffect(() => {
    applyPhase("ready");
    return () => {
      timers.current.forEach(clearTimeout);
      stopAssistantAudio();
      reset();
    };
  }, [applyPhase, reset]);

  useEffect(() => {
    if (!useLiveVoice) return;
    void ensureRecordingPermissionsAsync();
  }, []);

  const close = () => {
    stopAssistantAudio();
    reset();
    router.back();
  };

  const finishFlow = (userText?: string, audioUri?: string) => {
    void runVoiceFlow({ language, profile, fields }, userText, audioUri).then((result) => {
      setPresentation({
        phase: result.phase,
        badge: result.badge,
        primary: result.primary,
        secondary: result.secondary,
        voiceDraft: result.bookingDraft ?? null,
      });
      const speech = "speechAudioBase64" in result ? result.speechAudioBase64 : undefined;
      if (speech) {
        void playBase64Wav(speech);
      }
      if (result.phase === "prepared") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      if (result.phase === "prepared" && result.bookingDraft) {
        timers.current.push(setTimeout(() => router.push("/assistant/summary"), 1200));
      }
    });
  };

  const startListening = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!useLiveVoice) {
      applyPhase("listening");
      timers.current.push(setTimeout(() => applyPhase("processing"), 900));
      timers.current.push(setTimeout(() => finishFlow(textInput || undefined), 2200));
      return;
    }

    void (async () => {
      const { granted, canAskAgain } = await ensureRecordingPermissionsAsync();
      if (!granted) {
        applyPhase("error");
        setPresentation({
          phase: "error",
          badge: "Mic",
          primary: copy("assistantTextPlaceholder"),
          secondary: canAskAgain
            ? "Microphone permission is required."
            : "Microphone blocked — open Settings to allow access.",
        });
        if (!canAskAgain) {
          promptOpenMicrophoneSettings();
        }
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
      applyPhase("listening");
    })().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : "Could not start the microphone.";
      applyPhase("error");
      setPresentation({
        phase: "error",
        badge: "Mic",
        primary: copy("assistantTextPlaceholder"),
        secondary: message,
      });
    });
  };

  const stopListening = () => {
    if (!useLiveVoice || !isRecording) return;
    void (async () => {
      setIsRecording(false);
      applyPhase("processing");
      await recorder.stop();
      const uri = recorder.uri ?? recorder.getStatus().url;
      if (!uri) {
        setPresentation({
          phase: "error",
          badge: "Mic",
          primary: copy("assistantTextPlaceholder"),
          secondary: "Recording was not saved. Hold the mic a little longer and try again.",
        });
        return;
      }
      finishFlow(undefined, uri);
    })();
  };

  const sendText = () => {
    if (!textInput.trim()) return;
    setTextMode(false);
    applyPhase("processing");
    if (useLiveVoice) {
      finishFlow(textInput.trim());
      return;
    }
    timers.current.push(setTimeout(() => finishFlow(textInput.trim()), 700));
  };

  const toggleLanguage = () => {
    const next: AppLanguage = nextFunctionalLanguage(language);
    useAppStore.getState().setLanguage(next);
    applyPhase(phase, next);
  };

  return (
    <ScreenRoot topInsetColor={assistantColors.surface}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1"
      keyboardVerticalOffset={0}
      style={{ backgroundColor: assistantColors.surface }}
    >
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <IconButton
          icon={X}
          variant="default"
          accessibilityLabel="Close"
          onPress={close}
        />
        <Pressable
          onPress={toggleLanguage}
          className="flex-row items-center gap-2 rounded-full border px-4 py-2"
          style={{
            borderColor: assistantColors.border,
            backgroundColor: assistantColors.surfaceContainer,
          }}
        >
          <Languages size={18} color={assistantColors.primary} />
          <AppText variant="label" style={{ color: assistantColors.onSurface }}>
            {languageNativeName(language)}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityLabel="Help"
          className="flex-row items-center gap-1 rounded-full border px-3 py-2"
          style={{
            borderColor: assistantColors.border,
            backgroundColor: assistantColors.surfaceContainer,
          }}
        >
          <Headphones size={18} color={assistantColors.primary} />
          <AppText variant="caption" style={{ color: assistantColors.onSurface }}>
            Help
          </AppText>
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <View
          className="mb-6 flex-row items-center gap-2 rounded-full px-4 py-1.5"
          style={{ backgroundColor: assistantColors.primaryContainer }}
        >
          <AppText variant="label" style={{ color: assistantColors.onPrimaryContainer }}>
            {badge || (language === "hi" ? "तैयार" : language === "ml" ? "തയ്യാർ" : "Ready")}
          </AppText>
        </View>

        <VoiceOrb phase={phase} />

        <View className="mt-8 max-w-xs gap-3">
          {primary ? (
            <AppText
              variant="subtitle"
              className="text-center"
              style={{ color: assistantColors.onSurface }}
            >
              {primary}
            </AppText>
          ) : null}
          {secondary ? (
            <AppText
              variant="body"
              className="text-center"
              style={{ color: assistantColors.onSurfaceVariant }}
            >
              {secondary}
            </AppText>
          ) : null}
        </View>
      </View>

      <View
        className="items-center gap-4 px-5"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        {textMode ? (
          <View className="w-full flex-row items-center gap-2">
            <TextInput
              value={textInput}
              onChangeText={setTextInput}
              placeholder={copy("assistantTextPlaceholder")}
              placeholderTextColor={assistantColors.onSurfaceVariant}
              className="flex-1 rounded-full border px-4 py-3 font-sans text-base"
              style={{
                borderColor: assistantColors.border,
                backgroundColor: assistantColors.surfaceContainer,
                color: assistantColors.onSurface,
              }}
              onSubmitEditing={sendText}
            />
            <Pressable
              onPress={sendText}
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: assistantColors.primary }}
            >
              <Mic size={22} color={assistantColors.onPrimary} />
            </Pressable>
          </View>
        ) : (
          <View className="w-full flex-row items-center justify-between px-4">
            <Pressable
              onPress={() => setTextMode(true)}
              className="h-12 w-12 items-center justify-center rounded-full border"
              style={{
                borderColor: assistantColors.border,
                backgroundColor: assistantColors.surfaceContainer,
              }}
            >
              <Keyboard size={22} color={assistantColors.onSurface} />
            </Pressable>
            <Pressable
              onPress={isRecording ? stopListening : startListening}
              accessibilityLabel={isRecording ? "Stop recording" : "Tap to speak"}
              className="h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: assistantColors.primary }}
            >
              <Mic size={36} color={assistantColors.onPrimary} />
            </Pressable>
            <Pressable
              onPress={() => applyPhase("ready")}
              className="h-12 w-12 items-center justify-center rounded-full border"
              style={{
                borderColor: assistantColors.border,
                backgroundColor: assistantColors.surfaceContainer,
              }}
            >
              <X size={22} color={assistantColors.onSurface} />
            </Pressable>
          </View>
        )}
        <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant }}>
          {copy("assistantMicHint")}
        </AppText>
      </View>
    </KeyboardAvoidingView>
    </ScreenRoot>
  );
}