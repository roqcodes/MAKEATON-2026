import { useState } from "react";
import { View, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, AudioLines, X, Mic } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { AppText, Button, IconButton } from "@/components/ui";
import { useAssistantStore } from "@/stores/useAssistantStore";
import { useBookingsStore } from "@/stores/useBookingsStore";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { getCatalogItem } from "@/data/seed/catalog";
import { assistantColors } from "@/constants/assistant-theme";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { colors } from "@/constants/theme";
import { useCopy } from "@/hooks/useCopy";

export default function AssistantBookingSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const voiceDraft = useAssistantStore((s) => s.voiceDraft);
  const resetAssistant = useAssistantStore((s) => s.reset);
  const addBooking = useBookingsStore((s) => s.addBooking);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);
  const patchDraft = useBookingDraftStore((s) => s.patch);
  const [loading, setLoading] = useState(false);

  if (!voiceDraft) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: assistantColors.surface }}
      >
        <AppText style={{ color: assistantColors.onSurface }}>No voice draft</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const confirm = async () => {
    setLoading(true);
    const item = getCatalogItem(voiceDraft.equipmentId);
    if (item) startFromEquipment(item);
    patchDraft({
      fieldId: voiceDraft.fieldId,
      fieldLabel: voiceDraft.fieldLabel,
      fieldAcres: voiceDraft.fieldAcres,
      preferredDateLabel: voiceDraft.dateLabel,
      preferredTime: voiceDraft.timeLabel,
      estimatedTotalInr: voiceDraft.estimatedTotalInr,
    });
    addBooking({
      title: `${voiceDraft.equipmentName} (AI)`,
      status: "pending",
      dateLabel: `${voiceDraft.dateLabel}, ${voiceDraft.timeLabel}`,
      scheduleShort: `${voiceDraft.dateLabel}, ${voiceDraft.timeLabel}`,
      totalInr: voiceDraft.estimatedTotalInr,
      fieldLabel: voiceDraft.fieldLabel,
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await new Promise((r) => setTimeout(r, 400));
    setLoading(false);
    resetAssistant();
    router.replace("/(tabs)/bookings");
  };

  return (
    <ScreenRoot topInsetColor={assistantColors.surface}>
    <View className="flex-1" style={{ backgroundColor: assistantColors.surface }}>
      <View className="flex-row items-center justify-between px-5 pb-3">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Back"
          onPress={() => router.back()}
        />
        <View
          className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
          style={{ backgroundColor: assistantColors.primaryContainer }}
        >
          <AudioLines size={16} color={assistantColors.onPrimaryContainer} />
          <AppText variant="caption" style={{ color: assistantColors.onPrimaryContainer }}>
            {copy("aiPrepared")}
          </AppText>
        </View>
        <IconButton
          icon={X}
          variant="default"
          accessibilityLabel="Close"
          onPress={() => {
            resetAssistant();
            router.back();
          }}
        />
      </View>

      <AppScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
      >
        <AppText variant="title" style={{ color: assistantColors.onSurface }}>
          {copy("readyToBook")}
        </AppText>
        <AppText variant="caption" className="mt-2" style={{ color: assistantColors.onSurfaceVariant }}>
          {copy("checkVoiceRequest")}
        </AppText>

        <View className="mt-6 gap-4 rounded-lg border border-border bg-surface p-5">
          <View className="border-b border-border pb-4">
            <AppText variant="subtitle">{voiceDraft.equipmentName}</AppText>
            <AppText variant="caption" muted className="mt-1">
              Driver & tractor included
            </AppText>
          </View>
          <View className="flex-row justify-between">
            <AppText muted>{copy("field")}</AppText>
            <AppText variant="label">{voiceDraft.fieldLabel}</AppText>
          </View>
          <View className="flex-row justify-between">
            <AppText muted>{copy("dateTime")}</AppText>
            <AppText variant="label" className="tabular-nums">
              {voiceDraft.dateLabel}, {voiceDraft.timeLabel}
            </AppText>
          </View>
          <View className="flex-row justify-between border-t border-border pt-4">
            <AppText variant="label">{copy("estimatedTotal")}</AppText>
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{voiceDraft.estimatedTotalInr.toLocaleString("en-IN")}
            </AppText>
          </View>
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-2 self-start rounded-full bg-background px-4 py-2"
          >
            <Mic size={18} color={colors.primary} />
            <AppText variant="label" className="text-primary">
              {copy("speakToChange")}
            </AppText>
          </Pressable>
        </View>
      </AppScrollView>

      <View className="px-5 pb-6" style={{ paddingBottom: insets.bottom + 16 }}>
        <Button
          title={copy("confirmBooking")}
          loading={loading}
          onPress={confirm}
        />
      </View>
    </View>
    </ScreenRoot>
  );
}