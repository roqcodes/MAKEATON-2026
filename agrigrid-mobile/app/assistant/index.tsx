import { useCallback, useEffect, useRef, useState } from "react";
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
import {
  AudioQuality,
  IOSOutputFormat,
  type RecordingOptions,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Keyboard,
  Languages,
  Mic,
  Sparkles,
  Tractor,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import { AppText } from "@/components/ui";
import { useAssistantStore, type AssistantChatMessage } from "@/stores/useAssistantStore";
import { useAppStore } from "@/stores/useAppStore";
import { useFields } from "@/hooks/useFields";
import { runVoiceFlow } from "@/lib/assistant/voice-agent";
import { loadAssistantCatalog } from "@/lib/assistant/live-agent";
import { assistantColors } from "@/constants/assistant-theme";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { synthesizeSpeech, isVoiceBackendConfigured } from "@/lib/api/voice";
import { playBase64Wav, stopAssistantAudio } from "@/lib/assistant/play-tts";
import {
  ensureRecordingPermissionsAsync,
  promptOpenMicrophoneSettings,
} from "@/lib/assistant/recording-permissions";
import { EquipmentRecommendationCard } from "@/components/assistant/EquipmentRecommendationCard";
import { BookingDraftCard } from "@/components/assistant/BookingDraftCard";
import { DynamicProcessingView } from "@/components/assistant/DynamicProcessingView";
import type { CatalogItem } from "@/lib/types/catalog";
import type { AppLanguage } from "@/constants/i18n";
import { languageNativeName, nextFunctionalLanguage } from "@/constants/languages";
import { casualGreeting } from "@/lib/assistant/colloquial";

const useLiveVoice = isVoiceBackendConfigured;

const VOICE_RECORDING_PRESET: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  android: {
    outputFormat: "mpeg4",
    audioEncoder: "aac",
  },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.LOW,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 32000,
  },
};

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

  const [textInput, setTextInput] = useState("");
  const [isTextOpen, setIsTextOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const listRef = useRef<FlatList<AssistantChatMessage>>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorder = useAudioRecorder(VOICE_RECORDING_PRESET);

  // Pulse animation for recording ring
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.4);

  useEffect(() => {
    if (recording) {
      pulseScale.value = withRepeat(
        withSequence(withTiming(1.28, { duration: 600 }), withTiming(1, { duration: 600 })),
        -1,
        true,
      );
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(0.8, { duration: 600 }), withTiming(0.2, { duration: 600 })),
        -1,
        true,
      );
    } else {
      pulseScale.value = withTiming(1);
      pulseOpacity.value = withTiming(0.3);
    }
  }, [recording, pulseOpacity, pulseScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  useEffect(() => {
    void loadAssistantCatalog();
    if (!useLiveVoice) return;
    void ensureRecordingPermissionsAsync();
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopAssistantAudio();
    };
  }, []);

  useEffect(() => {
    if (!messages.length) return;
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [messages.length, busy]);

  const speakText = async (id: string, text: string) => {
    if (!useLiveVoice || !talkBack || !text.trim()) return;
    setSpeakingId(id);
    try {
      const audio = await synthesizeSpeech({ text, language });
      await playBase64Wav(audio);
    } catch {
      // Audio is supplementary; text is already in the UI.
    } finally {
      setSpeakingId(null);
    }
  };

  const processTurn = async (
    userText: string | undefined,
    audioUri?: string,
    placeholderId?: string,
  ) => {
    setBusy(true);
    const history = useAssistantStore
      .getState()
      .messages.filter((m) => m.text && m.text !== "…")
      .map((m) => ({ role: m.role, text: m.text }));

    const onTranscriptReady = (transcriptText: string) => {
      if (placeholderId) {
        patchMessage(placeholderId, { text: transcriptText.trim() });
      }
    };

    const result = await runVoiceFlow(
      { language, profile, fields },
      userText,
      audioUri,
      history,
      onTranscriptReady,
    );

    if (placeholderId && result.transcript) {
      patchMessage(placeholderId, { text: result.transcript.trim() });
    }

    const replyMsg: AssistantChatMessage = {
      id: messageId(),
      role: "assistant",
      text: result.reply,
      at: Date.now(),
      items: result.matchedItems,
      booking: result.bookingDraft,
    };

    appendMessage(replyMsg);
    setBusy(false);

    if (result.phase === "prepared") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    void speakText(replyMsg.id, result.reply);
  };

  const handleSendText = () => {
    const text = textInput.trim();
    if (!text || busy || recording) return;
    setTextInput("");
    setIsTextOpen(false);
    appendMessage({ id: messageId(), role: "user", text, at: Date.now() });
    void processTurn(text);
  };

  const handleSuggestionPress = (phrase: string) => {
    if (busy || recording) return;
    appendMessage({ id: messageId(), role: "user", text: phrase, at: Date.now() });
    void processTurn(phrase);
  };

  const handleSelectItem = (item: CatalogItem) => {
    const text =
      language === "hi"
        ? `${item.name} बुक करना है`
        : language === "ml"
          ? `${item.name} ബുക്ക് ചെയ്യണം`
          : `Book ${item.name}`;
    appendMessage({ id: messageId(), role: "user", text, at: Date.now() });
    void processTurn(text);
  };

  const handleConfirmDraft = (booking: NonNullable<AssistantChatMessage["booking"]>) => {
    setVoiceDraft(booking);
    router.push("/assistant/summary");
  };

  const startRecording = () => {
    if (busy || recording) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void (async () => {
      const { granted, canAskAgain } = await ensureRecordingPermissionsAsync();
      if (!granted) {
        appendMessage({
          id: messageId(),
          role: "assistant",
          text: canAskAgain
            ? "माइक की अनुमति चाहिए, कृपया सेटिंग में चालू करें।"
            : "माइक बंद है। ऐप सेटिंग्स में जाकर अनुमति दें।",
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
      setRecordingSeconds(0);

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    })().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : "Microphone error";
      appendMessage({ id: messageId(), role: "assistant", text: msg, at: Date.now() });
    });
  };

  const stopAndSendRecording = () => {
    if (!recording) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    void (async () => {
      setRecording(false);
      await recorder.stop();
      const uri = recorder.uri ?? recorder.getStatus().url;
      const placeholderId = messageId();
      appendMessage({ id: placeholderId, role: "user", text: "…", at: Date.now() });

      if (!uri) {
        patchMessage(placeholderId, { text: "Voice note" });
        appendMessage({
          id: messageId(),
          role: "assistant",
          text: "रिकॉर्डिंग सेव नहीं हो पाई। थोड़ा लंबा बोलकर दोबारा प्रयास करें।",
          at: Date.now(),
        });
        return;
      }

      await processTurn(undefined, uri, placeholderId);
    })();
  };

  const cancelRecording = () => {
    if (!recording) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    setRecordingSeconds(0);
    void (async () => {
      try {
        await recorder.stop();
      } catch {
        // Discard error
      }
    })();
  };

  const toggleLanguage = () => {
    const next: AppLanguage = nextFunctionalLanguage(language);
    useAppStore.getState().setLanguage(next);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <ScreenRoot topInsetColor={assistantColors.surface}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
        style={{ backgroundColor: assistantColors.surface }}
      >
        {/* Top Header */}
        <View className="flex-row items-center justify-between border-b border-slate-200/60 bg-white px-4 py-2.5">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Close"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 active:bg-slate-100"
          >
            <ArrowLeft size={20} color={assistantColors.onSurface} />
          </Pressable>

          <View className="items-center">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-emerald-500" />
              <AppText variant="label" style={{ color: assistantColors.onSurface, fontWeight: "700" }}>
                {language === "hi" ? "इंदौर यार्ड सहायक" : language === "ml" ? "യാർഡ് സഹായി" : "Indore Yard AI"}
              </AppText>
            </View>
            <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontSize: 11 }}>
              {busy ? (language === "hi" ? "सोच रहा हूँ…" : "Processing…") : "Online · Voice & Booking"}
            </AppText>
          </View>

          <View className="flex-row items-center gap-1">
            <Pressable
              onPress={toggleLanguage}
              accessibilityLabel="Switch Language"
              className="h-10 px-2.5 flex-row items-center gap-1 rounded-xl bg-slate-50 active:bg-slate-100"
            >
              <Languages size={15} color={assistantColors.primary} />
              <AppText variant="caption" style={{ color: assistantColors.primary, fontWeight: "700", fontSize: 11 }}>
                {languageNativeName(language).slice(0, 3)}
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => {
                if (talkBack) stopAssistantAudio();
                setTalkBack(!talkBack);
              }}
              accessibilityLabel={talkBack ? "Talk-back On" : "Talk-back Off"}
              className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 active:bg-slate-100"
            >
              {talkBack ? (
                <Volume2 size={18} color={assistantColors.primary} />
              ) : (
                <VolumeX size={18} color={assistantColors.onSurfaceVariant} />
              )}
            </Pressable>

            <Pressable
              onPress={clearChat}
              accessibilityLabel="Clear conversation"
              className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 active:bg-slate-100"
            >
              <Trash2 size={17} color={assistantColors.onSurfaceVariant} />
            </Pressable>
          </View>
        </View>

        {/* Conversation Stream */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 120,
            flexGrow: 1,
          }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <Animated.View entering={FadeIn.duration(250)} className="flex-1 justify-center py-6">
              {/* Friendly Welcome Card */}
              <View
                className="rounded-3xl border bg-white p-5 shadow-sm"
                style={{ borderColor: assistantColors.border }}
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className="h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: assistantColors.primaryContainer }}
                  >
                    <Tractor size={24} color={assistantColors.primary} />
                  </View>
                  <View className="flex-1">
                    <AppText variant="label" style={{ color: assistantColors.onSurface, fontWeight: "800", fontSize: 16 }}>
                      {language === "hi"
                        ? `राम-राम ${profile?.name ? `${profile.name} जी` : "जी"}!`
                        : `Namaste ${profile?.name ? profile.name : "Farmer"}!`}
                    </AppText>
                    <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant }}>
                      {language === "hi"
                        ? "एग्रीग्रिड यार्ड में आपका स्वागत है।"
                        : "Welcome to AgriGrid Machinery Hub."}
                    </AppText>
                  </View>
                </View>

                <View className="mt-4 rounded-2xl bg-slate-50 p-3.5">
                  <AppText style={{ color: assistantColors.onSurface, lineHeight: 22, fontSize: 14 }}>
                    {casualGreeting(language, profile?.name)}
                  </AppText>
                </View>

                {/* Quick Prompts */}
                <View className="mt-4">
                  <AppText
                    variant="caption"
                    className="mb-2"
                    style={{ color: assistantColors.onSurfaceVariant, fontWeight: "600", fontSize: 11 }}
                  >
                    {language === "hi" ? "त्वरित विकल्प (टैप करें):" : "Suggested inquiries:"}
                  </AppText>

                  <View className="flex-row flex-wrap gap-2">
                    {[
                      language === "hi" ? "🚜 रोटावेटर कल सुबह" : "🚜 Rotavator tomorrow morning",
                      language === "hi" ? "🌾 कंबाइन हार्वेस्टर रेट" : "🌾 Harvester rates",
                      language === "hi" ? "📋 उपलब्ध मशीनें दिखाओ" : "📋 List all machines",
                      language === "hi" ? "🌱 ट्रैक्टर चाहिए" : "🌱 Tractor for my field",
                    ].map((prompt, idx) => (
                      <Pressable
                        key={idx}
                        onPress={() => handleSuggestionPress(prompt)}
                        className="rounded-full border bg-white px-3.5 py-2 active:bg-slate-50"
                        style={{ borderColor: assistantColors.border }}
                      >
                        <AppText variant="caption" style={{ color: assistantColors.primary, fontWeight: "600" }}>
                          {prompt}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            </Animated.View>
          }
          renderItem={({ item }) => {
            const isUser = item.role === "user";

            if (isUser) {
              return (
                <Animated.View entering={FadeInUp.duration(200)} className="mb-3 max-w-[82%] self-end">
                  <View
                    className="rounded-2xl rounded-tr-none px-4 py-3"
                    style={{
                      backgroundColor: assistantColors.primary,
                      shadowColor: "#164E3C",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.12,
                      shadowRadius: 4,
                      elevation: 2,
                    }}
                  >
                    <AppText style={{ color: "#FFFFFF", fontSize: 15, lineHeight: 22, fontWeight: "500" }}>
                      {item.text}
                    </AppText>
                  </View>
                </Animated.View>
              );
            }

            return (
              <Animated.View entering={FadeInDown.duration(220)} className="mb-4 w-full">
                {/* Assistant Speech Bubble */}
                <View
                  className="rounded-2xl rounded-tl-none border bg-white p-4"
                  style={{
                    borderColor: assistantColors.border,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.04,
                    shadowRadius: 5,
                    elevation: 1,
                  }}
                >
                  <View className="mb-2 flex-row items-center justify-between">
                    <View className="flex-row items-center gap-1.5">
                      <View
                        className="h-6 w-6 items-center justify-center rounded-full"
                        style={{ backgroundColor: assistantColors.primaryContainer }}
                      >
                        <Sparkles size={12} color={assistantColors.primary} />
                      </View>
                      <AppText
                        variant="caption"
                        style={{ color: assistantColors.primary, fontWeight: "700", fontSize: 11 }}
                      >
                        {language === "hi" ? "यार्ड प्रबंधक" : "Yard Manager"}
                      </AppText>
                    </View>

                    <Pressable
                      onPress={() => void speakText(item.id, item.text)}
                      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                      style={{ backgroundColor: assistantColors.tagBg }}
                      accessibilityLabel="Play audio"
                    >
                      {speakingId === item.id ? (
                        <ActivityIndicator size="small" color={assistantColors.primary} />
                      ) : (
                        <Volume2 size={13} color={assistantColors.primary} />
                      )}
                      <AppText variant="caption" style={{ color: assistantColors.primary, fontSize: 11, fontWeight: "600" }}>
                        {speakingId === item.id
                          ? "Playing"
                          : language === "hi"
                            ? "सुनें"
                            : "Hear"}
                      </AppText>
                    </Pressable>
                  </View>

                  <AppText style={{ color: assistantColors.onSurface, fontSize: 15, lineHeight: 23 }}>
                    {item.text}
                  </AppText>

                  {/* Matching machinery carousel if user asked about a category / options */}
                  {item.items && item.items.length > 0 ? (
                    <EquipmentRecommendationCard
                      items={item.items}
                      language={language}
                      onSelect={handleSelectItem}
                    />
                  ) : null}

                  {/* Booking draft card if ready */}
                  {item.booking ? (
                    <BookingDraftCard
                      draft={item.booking}
                      language={language}
                      onConfirm={() => handleConfirmDraft(item.booking!)}
                      onModify={() => {
                        handleSuggestionPress(
                          language === "hi"
                            ? "दूसरे खेत के लिए तारीख बदलें"
                            : "Change plot or date",
                        );
                      }}
                    />
                  ) : null}
                </View>
              </Animated.View>
            );
          }}
          ListFooterComponent={busy ? <DynamicProcessingView language={language} /> : <View className="h-4" />}
        />

        {/* Expandable Text Input Sheet (Left Button Popup) */}
        {isTextOpen ? (
          <Animated.View
            entering={FadeInUp.duration(180)}
            exiting={FadeOut.duration(120)}
            className="absolute left-4 right-4 z-20 rounded-2xl border bg-white p-3 shadow-lg"
            style={{
              bottom: insets.bottom + 90,
              borderColor: assistantColors.border,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 10,
              elevation: 6,
            }}
          >
            <View className="flex-row items-center justify-between pb-1.5">
              <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontWeight: "600" }}>
                {language === "hi" ? "संदेश टाइप करें:" : "Type your query:"}
              </AppText>
              <Pressable
                onPress={() => setIsTextOpen(false)}
                className="h-7 w-7 items-center justify-center rounded-full bg-slate-100"
              >
                <X size={14} color={assistantColors.onSurface} />
              </Pressable>
            </View>

            <View className="flex-row items-center gap-2">
              <TextInput
                value={textInput}
                onChangeText={setTextInput}
                placeholder={copy("assistantTextPlaceholder")}
                placeholderTextColor={assistantColors.onSurfaceVariant}
                autoFocus
                className="flex-1 rounded-xl bg-slate-50 px-3.5 py-2.5 font-sans text-base text-slate-800"
                onSubmitEditing={handleSendText}
              />
              <Pressable
                onPress={handleSendText}
                disabled={!textInput.trim() || busy}
                className="h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: assistantColors.primary,
                  opacity: !textInput.trim() || busy ? 0.4 : 1,
                }}
              >
                <ArrowUp size={18} color="#FFFFFF" strokeWidth={2.5} />
              </Pressable>
            </View>
          </Animated.View>
        ) : null}

        {/* Bottom Floating Control Dock */}
        <View
          className="absolute bottom-0 left-0 right-0 border-t border-slate-200/70 bg-white px-6 pt-3"
          style={{
            paddingBottom: insets.bottom + 8,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -3 },
            shadowOpacity: 0.05,
            shadowRadius: 10,
            elevation: 8,
          }}
        >
          {/* Active Recording State Banner */}
          {recording ? (
            <Animated.View
              entering={FadeIn.duration(150)}
              exiting={FadeOut.duration(150)}
              className="mb-3 flex-row items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5"
            >
              <View className="h-2.5 w-2.5 rounded-full bg-rose-600" />
              <AppText variant="caption" style={{ color: "#BE123C", fontWeight: "700" }}>
                {language === "hi" ? "आवाज़ रिकॉर्ड हो रही है" : "Recording voice"} · {formatSeconds(recordingSeconds)}
              </AppText>
            </Animated.View>
          ) : null}

          {/* Controls Row: Left (Keyboard) - Center (Big Mic/Send) - Right (Cancel/Helper) */}
          <View className="flex-row items-center justify-between">
            {/* Left Button: Small Keyboard Icon */}
            <Pressable
              onPress={() => {
                if (recording) return;
                setIsTextOpen(!isTextOpen);
              }}
              disabled={recording}
              accessibilityLabel={isTextOpen ? "Close keyboard" : "Type a message"}
              className="h-12 w-12 items-center justify-center rounded-2xl border active:bg-slate-50"
              style={{
                borderColor: assistantColors.border,
                backgroundColor: isTextOpen ? assistantColors.primaryContainer : "#FFFFFF",
                opacity: recording ? 0.4 : 1,
              }}
            >
              <Keyboard size={22} color={isTextOpen ? assistantColors.primary : assistantColors.onSurface} />
            </Pressable>

            {/* Center: BIG Audio / Send Button */}
            <View className="relative items-center justify-center">
              {/* Animated Ripple for Recording */}
              {recording ? (
                <Animated.View
                  style={[
                    pulseStyle,
                    {
                      position: "absolute",
                      width: 98,
                      height: 98,
                      borderRadius: 49,
                      backgroundColor: assistantColors.recordingBg,
                    },
                  ]}
                />
              ) : null}

              <Pressable
                onPress={recording ? stopAndSendRecording : startRecording}
                disabled={busy}
                accessibilityLabel={recording ? "Send recording" : "Record voice"}
                className="h-20 w-20 items-center justify-center rounded-full active:scale-95"
                style={{
                  backgroundColor: assistantColors.primary,
                  shadowColor: "#164E3C",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.25,
                  shadowRadius: 10,
                  elevation: 6,
                  opacity: busy ? 0.6 : 1,
                }}
              >
                {recording ? (
                  <ArrowUp size={34} color="#FFFFFF" strokeWidth={2.8} />
                ) : (
                  <Mic size={34} color="#FFFFFF" strokeWidth={2.3} />
                )}
              </Pressable>
            </View>

            {/* Right Button: Cancel X during recording, or TalkBack/Clear status */}
            {recording ? (
              <Animated.View entering={FadeIn.duration(150)}>
                <Pressable
                  onPress={cancelRecording}
                  accessibilityLabel="Cancel recording"
                  className="h-12 w-12 items-center justify-center rounded-2xl active:opacity-80"
                  style={{ backgroundColor: assistantColors.errorBg }}
                >
                  <X size={22} color={assistantColors.error} strokeWidth={2.5} />
                </Pressable>
              </Animated.View>
            ) : (
              <Pressable
                onPress={() => {
                  handleSuggestionPress(
                    language === "hi"
                      ? "उपलब्ध मशीनें और रेट दिखाओ"
                      : "Show available machines and rates",
                  );
                }}
                disabled={busy}
                accessibilityLabel="Catalog suggestions"
                className="h-12 w-12 items-center justify-center rounded-2xl border active:bg-slate-50"
                style={{ borderColor: assistantColors.border, backgroundColor: "#FFFFFF" }}
              >
                <Sparkles size={20} color={assistantColors.primary} />
              </Pressable>
            )}
          </View>

          {/* Subtext Hint */}
          <AppText
            variant="caption"
            className="mt-2 text-center"
            style={{ color: assistantColors.onSurfaceVariant, fontSize: 11 }}
          >
            {recording
              ? language === "hi"
                ? "भेजने के लिए हरे तीर (Send) पर टैप करें, रद्द करने के लिए X दबाएँ"
                : "Tap green arrow to send, or X to cancel"
              : language === "hi"
                ? "माइक दबाकर बोलें • जैसे 'रोटावेटर कल सुबह चाहिए' या 'ट्रैक्टर रेट'"
                : "Tap mic to speak • e.g. 'Rotavator for tomorrow' or 'Show tractors'"}
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </ScreenRoot>
  );
}
