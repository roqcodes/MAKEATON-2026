import { useState } from "react";
import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, AudioLines, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { AppText, Button, IconButton, Banner } from "@/components/ui";
import { useAssistantStore } from "@/stores/useAssistantStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { requestBookingViaRpc } from "@/lib/api/bookings-live";
import { assistantColors } from "@/constants/assistant-theme";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";

export default function AssistantBookingSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const voiceDraft = useAssistantStore((s) => s.voiceDraft);
  const setVoiceDraft = useAssistantStore((s) => s.setVoiceDraft);
  const customerId = useAuthStore((s) => s.customerId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!voiceDraft) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: assistantColors.surface }}>
        <AppText style={{ color: assistantColors.onSurface }}>No voice draft</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const confirm = async () => {
    let linkedId = customerId;
    if (!linkedId) {
      await useAuthStore.getState().refreshProfileLink();
      linkedId = useAuthStore.getState().customerId;
    }
    if (!linkedId) {
      setError(useAuthStore.getState().authError ?? "Sign in to confirm this booking");
      return;
    }
    setLoading(true);
    setError(null);
    const idempotencyKey = `assistant-${voiceDraft.equipmentId}-${voiceDraft.fieldId}-${voiceDraft.preferredDateIso}`;
    const result = await requestBookingViaRpc({
      customerId: linkedId,
      assetId: voiceDraft.equipmentId,
      fieldId: voiceDraft.fieldId,
      pricingUnit: voiceDraft.pricingUnit,
      agreedRateInr: voiceDraft.agreedRateInr,
      estimatedQuantity: voiceDraft.pricingUnit === "acre" ? voiceDraft.fieldAcres : undefined,
      preferredDate: voiceDraft.preferredDateIso,
      preferredTimeWindow: voiceDraft.preferredTimeWindow,
      source: "assistant",
      notes: "Requested via voice assistant",
      idempotencyKey,
    });
    setLoading(false);
    if (result.error || !result.bookingId) {
      setError(result.error ?? "Could not create booking");
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setVoiceDraft(null);
    router.replace({ pathname: "/booking/[id]", params: { id: result.bookingId } });
  };

  return (
    <ScreenRoot topInsetColor={assistantColors.surface}>
      <View className="flex-1" style={{ backgroundColor: assistantColors.surface }}>
        <View className="flex-row items-center justify-between px-5 pb-3">
          <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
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
              setVoiceDraft(null);
              router.back();
            }}
          />
        </View>

        <AppScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
          <AppText variant="title" style={{ color: assistantColors.onSurface }}>
            {voiceDraft.equipmentName}
          </AppText>
          <AppText variant="body" className="mt-2" style={{ color: assistantColors.onSurfaceVariant }}>
            {voiceDraft.fieldLabel}
          </AppText>
          <AppText variant="caption" className="mt-1 tabular-nums" style={{ color: assistantColors.onSurfaceVariant }}>
            {voiceDraft.dateLabel} · {voiceDraft.timeLabel}
          </AppText>
          <AppText variant="subtitle" className="mt-4 tabular-nums" style={{ color: assistantColors.primary }}>
            ₹{voiceDraft.estimatedTotalInr.toLocaleString("en-IN")} est.
          </AppText>

          {error ? <Banner title="Booking failed" message={error} className="mt-6" /> : null}

          <Button title={copy("confirmBooking")} size="lg" className="mt-8" loading={loading} onPress={confirm} />

          <Button
            title="Re-record request"
            variant="ghost"
            size="md"
            className="mt-4 w-full"
            onPress={() => router.push("/assistant")}
          />
        </AppScrollView>
      </View>
    </ScreenRoot>
  );
}