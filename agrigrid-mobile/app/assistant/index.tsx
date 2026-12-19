import { useEffect, useRef, useState } from "react";
import {
  View,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { ArrowUp, Mic, Square, Trash2, Volume2, VolumeX, X } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { useAssistantStore, type AssistantChatMessage } from "@/stores/useAssistantStore";
import { useAppStore } from "@/stores/useAppStore";
import { useFields } from "@/hooks/useFields";
import { runVoiceFlow } from "@/lib/assistant/voice-agent";
import { assistantColors } from "@/constants/assistant-theme";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { synthesizeSpeech } from "@/lib/api/voice";
import { isVoiceBackendConfigured } from "@/lib/api/voice";
import { playBase64Wav, stopAssistantAudio } from "@/lib/assistant/play-tts";
import {
  ensureRecordingPermissionsAsync,
  promptOpenMicrophoneSettings,
} from "@/lib/assistant/recording-permissions";

const useLiveVoice = isVoiceBackendConfigured;

function messageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const language = useAppStore((s) => s.language);
  const profile = useAppStore((s) => s.profile);
  const { fields } = useFields();

  const messages = useAssistantStore((s) => s.messages);
  const talkBack = useAssistantStore((s) => s.talkBack);
  const appendMessage = useAssistantStore((s) => s.appendMessage);
  const patchMessage = useAssistantStore((s) => s.patchMessage);
  const clearChat = useAssistantStore((s) => s.clearChat);
  const setTalkBack = useAssistantStore((s) => s.setTalkBack);
  const setVoiceDraft = useAssistantStore((s) => s.setVoiceDraft);

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const listRef = useRef<FlatList<AssistantChatMessage>>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  useEffect(() => {
    if (!useLiveVoice) return;
    void ensureRecordingPermissionsAsync();
  }, []);

  useEffect(() => {
    return () => stopAssistantAudio();
  }, []);

  useEffect(() => {
    if (!messages.length) return;
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 40);
    return () => clearTimeout(timer);
  }, [messages.length, busy]);

  const speak = async (id: string, text: string) => {
    if (!useLiveVoice || !talkBack || !text.trim()) return;
    setSpeakingId(id);
    try {
      const audio = await synthesizeSpeech({ text, language });
      await playBase64Wav(audio);
    } catch {
      // Text is already in the thread. Voice is optional.
    } finally {
      setSpeakingId(null);
    }
  };

  const answer = async (
    userText: string | undefined,
    audioUri?: string,
    placeholderId?: string,
    history: { role: "user" | "assistant"; text: string }[] = [],
  ) => {
    setBusy(true);

    const result = await runVoiceFlow({ language, profile, fields }, userText, audioUri, history);
    if (placeholderId) {
      patchMessage(placeholderId, { text: result.transcript?.trim() || userText || "…" });
    }
    const reply: AssistantChatMessage = {
      id: messageId(),
      role: "assistant",
      text: result.reply,
      at: Date.now(),
      booking: result.bookingDraft,
    };
    appendMessage(reply);
    setBusy(false);
    if (result.phase === "prepared") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    void speak(reply.id, result.reply);
  };

  const sendText = () => {
    const text = draft.trim();
    if (!text || busy || recording) return;
    const history = messages
      .filter((message) => message.text && message.text !== "…")
      .map((message) => ({ role: message.role, text: message.text }));
    setDraft("");
    appendMessage({ id: messageId(), role: "user", text, at: Date.now() });
    void answer(text, undefined, undefined, history);
  };

  const startListening = () => {
    if (busy || recording) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void (async () => {
      const { granted, canAskAgain } = await ensureRecordingPermissionsAsync();
      if (!granted) {
        appendMessage({
          id: messageId(),
          role: "assistant",
          text: canAskAgain
            ? "Mic permission chahiye, warna main sun nahi paunga."
            : "Mic band hai. Settings mein allow kar do.",
          at: Date.now(),
        });
        if (!canAskAgain) promptOpenMicrophoneSettings();
        return;
      }
      stopAssistantAudio();
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldRouteThroughEarpiece: false,
        interruptionMode: "doNotMix",
        shouldPlayInBackground: false,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
    })().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : "Could not start the microphone.";
      appendMessage({ id: messageId(), role: "assistant", text: message, at: Date.now() });
    });
  };

  const stopListening = () => {
    if (!recording) return;
    void (async () => {
      setRecording(false);
      await recorder.stop();
      const history = useAssistantStore
        .getState()
        .messages.filter((message) => message.text && message.text !== "…")
        .map((message) => ({ role: message.role, text: message.text }));
      const uri = recorder.uri ?? recorder.getStatus().url;
      const placeholderId = messageId();
      appendMessage({ id: placeholderId, role: "user", text: "…", at: Date.now() });
      if (!uri) {
        patchMessage(placeholderId, { text: "Voice note" });
        appendMessage({
          id: messageId(),
          role: "assistant",
          text: "Recording save nahi hui. Thodi der aur bol ke try karo.",
          at: Date.now(),
        });
        return;
      }
      await answer(undefined, uri, placeholderId, history);
    })();
  };

  const openBooking = (booking: NonNullable<AssistantChatMessage["booking"]>) => {
    setVoiceDraft(booking);
    router.push("/assistant/summary");
  };

  return (
    <ScreenRoot topInsetColor={assistantColors.surface}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
        style={{ backgroundColor: assistantColors.surface }}
      >
        <View className="flex-row items-center justify-between px-3 pb-2 pt-2">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Close"
            className="h-11 w-11 items-center justify-center"
          >
            <X size={22} color={assistantColors.onSurface} />
          </Pressable>
          <View className="items-center">
            <AppText variant="label" style={{ color: assistantColors.onSurface }}>
              {language === "hi" ? "यार्ड से बात" : language === "ml" ? "യാർഡ് ചാറ്റ്" : "Yard chat"}
            </AppText>
            <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant }}>
              {busy ? (language === "hi" ? "लिख रहा हूँ…" : "Typing…") : recording ? "Listening…" : "Online"}
            </AppText>
          </View>
          <View className="flex-row">
            <Pressable
              onPress={() => {
                if (talkBack) stopAssistantAudio();
                setTalkBack(!talkBack);
              }}
              accessibilityLabel={talkBack ? "Turn talk-back off" : "Turn talk-back on"}
              className="h-11 w-11 items-center justify-center"
            >
              {talkBack ? (
                <Volume2 size={20} color={assistantColors.onSurface} />
              ) : (
                <VolumeX size={20} color={assistantColors.onSurfaceVariant} />
              )}
            </Pressable>
            <Pressable
              onPress={clearChat}
              accessibilityLabel="Clear chat"
              className="h-11 w-11 items-center justify-center"
            >
              <Trash2 size={20} color={assistantColors.onSurface} />
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 12,
            flexGrow: 1,
          }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View className="flex-1 justify-end pb-4">
              <View
                className="max-w-[85%] rounded-3xl rounded-bl-md px-4 py-3"
                style={{ backgroundColor: assistantColors.surfaceContainer }}
              >
                <AppText style={{ color: assistantColors.onSurface }}>
                  {language === "hi"
                    ? "बोलो भाई, क्या बुक करना है? मशीन, खेत और दिन बता दो।"
                    : language === "ml"
                      ? "പറയൂ, എന്ത് ബുക്ക് ചെയ്യണം? യന്ത്രം, വയൽ, ദിവസം മതി."
                      : "Tell me what you want booked — machine, field, and day."}
                </AppText>
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const mine = item.role === "user";
            return (
              <View className={`mb-3 max-w-[85%] ${mine ? "self-end" : "self-start"}`}>
                <View
                  className={`rounded-3xl px-4 py-3 ${mine ? "rounded-br-md" : "rounded-bl-md"}`}
                  style={{
                    backgroundColor: mine ? assistantColors.primary : assistantColors.surfaceContainer,
                  }}
                >
                  <AppText style={{ color: mine ? assistantColors.onPrimary : assistantColors.onSurface }}>
                    {item.text}
                  </AppText>
                  {item.booking ? (
                    <Pressable
                      onPress={() => openBooking(item.booking!)}
                      className="mt-3 rounded-2xl px-3 py-2"
                      style={{ backgroundColor: assistantColors.primary }}
                      accessibilityRole="button"
                      accessibilityLabel="Review booking"
                    >
                      <AppText variant="label" style={{ color: assistantColors.onPrimary }}>
                        {item.booking.equipmentName} · ₹{item.booking.estimatedTotalInr.toLocaleString("en-IN")}
                      </AppText>
                      <AppText variant="caption" style={{ color: assistantColors.onPrimaryContainer }}>
                        {language === "hi" ? "बुकिंग देखो" : "Review booking"}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
                {!mine ? (
                  <Pressable
                    onPress={() => void speak(item.id, item.text)}
                    className="mt-1 flex-row items-center gap-1 self-start px-1"
                    accessibilityLabel="Play reply"
                  >
                    {speakingId === item.id ? (
                      <ActivityIndicator size="small" color={assistantColors.primary} />
                    ) : (
                      <Volume2 size={14} color={assistantColors.onSurfaceVariant} />
                    )}
                    <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant }}>
                      {talkBack ? "Talk back" : "Tap to hear"}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
          ListFooterComponent={
            busy ? (
              <View
                className="mb-2 self-start rounded-3xl rounded-bl-md px-4 py-3"
                style={{ backgroundColor: assistantColors.surfaceContainer }}
              >
                <AppText style={{ color: assistantColors.onSurfaceVariant }}>…</AppText>
              </View>
            ) : (
              <View />
            )
          }
        />

        <View
          className="flex-row items-end gap-2 px-3 pt-2"
          style={{ paddingBottom: insets.bottom + 10 }}
        >
          <Pressable
            onPress={recording ? stopListening : startListening}
            disabled={busy}
            accessibilityLabel={recording ? "Stop recording" : "Record voice"}
            className="h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: recording ? assistantColors.error : assistantColors.surfaceContainer }}
          >
            {recording ? (
              <Square size={18} color={assistantColors.onPrimary} />
            ) : (
              <Mic size={20} color={assistantColors.onSurface} />
            )}
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={recording ? "Listening…" : copy("assistantTextPlaceholder")}
            placeholderTextColor={assistantColors.onSurfaceVariant}
            editable={!recording}
            multiline
            className="max-h-28 flex-1 rounded-3xl border px-4 py-3 font-sans text-base"
            style={{
              borderColor: assistantColors.border,
              backgroundColor: assistantColors.surfaceContainer,
              color: assistantColors.onSurface,
            }}
            onSubmitEditing={sendText}
          />
          <Pressable
            onPress={sendText}
            disabled={busy || recording || !draft.trim()}
            accessibilityLabel="Send message"
            className="h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: assistantColors.primary,
              opacity: busy || recording || !draft.trim() ? 0.45 : 1,
            }}
          >
            <ArrowUp size={20} color={assistantColors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenRoot>
  );
}
