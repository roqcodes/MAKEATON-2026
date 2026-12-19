import { useEffect, useState } from "react";
import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  AppText,
  Button,
  Banner,
  Collapsible,
  IconButton,
} from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { useBookingsStore } from "@/stores/useBookingsStore";
import { resolveCatalogItem } from "@/lib/api/catalog";
import { createLiveBookingRequest } from "@/lib/api/bookings-live";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLiveBackend } from "@/constants/app-config";
import { estimateBookingTotal, isDraftComplete } from "@/lib/booking-pricing";

export default function BookingConfirmScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const { draft, reset } = useBookingDraftStore();
  const addBooking = useBookingsStore((s) => s.addBooking);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const customerId = useAuthStore((s) => s.customerId);
  const [item, setItem] = useState<Awaited<ReturnType<typeof resolveCatalogItem>>>(undefined);
  const [catalogLoading, setCatalogLoading] = useState(Boolean(draft.equipmentId));

  useEffect(() => {
    if (!draft.equipmentId) return;
    let cancelled = false;
    void resolveCatalogItem(draft.equipmentId).then((resolved) => {
      if (!cancelled) {
        setItem(resolved);
        setCatalogLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [draft.equipmentId]);

  if (catalogLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!item || !isDraftComplete(draft)) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>Booking details incomplete</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const pricing = estimateBookingTotal(item, draft.fieldAcres);

  const submit = async () => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 400));
    const idempotencyKey = `mobile-${Date.now()}`;
    const fieldIsUuid =
      draft.fieldId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(draft.fieldId);
    if (useLiveBackend && customerId && draft.equipmentId) {
      const live = await createLiveBookingRequest({
        customerId,
        serviceCatalogItemId: draft.equipmentId,
        fieldId: fieldIsUuid ? draft.fieldId : undefined,
        pricingUnit: item.unit,
        agreedRateInr: item.priceInr,
        estimatedQuantity: draft.fieldAcres,
        notes: draft.gateNote,
        idempotencyKey,
      });
      if (live.error && __DEV__) console.warn("[AgriGrid] live booking failed", live.error);
    }
    const id = addBooking({
      title: item.name,
      status: "pending",
      dateLabel: `${draft.preferredDateLabel}, ${draft.preferredTime}`,
      scheduleShort: `${draft.preferredDateLabel}, ${draft.preferredTime}`,
      totalInr: draft.estimatedTotalInr,
      fieldLabel: draft.fieldLabel,
    });
    if (__DEV__) console.log("[AgriGrid] booking created", id);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
    setSubmitting(false);
    reset();
    setTimeout(() => router.replace("/(tabs)/bookings"), 1200);
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          disabled={submitted}
        />
        <AppText variant="label">{copy("reviewBooking")}</AppText>
        <AppText variant="caption" muted>
          {copy("step3of3")}
        </AppText>
      </View>

      <AppScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
          flexGrow: 1,
        }}
      >
        <AppText variant="title">{copy("confirmBooking")}</AppText>
        <AppText variant="caption" className="mt-2" muted>
          {copy("confirmSubtitle")}
        </AppText>

        <View className="mt-6 gap-4 rounded-lg border border-border bg-surface p-5">
          <View className="border-b border-border pb-4">
            <AppText variant="subtitle">{item.name}</AppText>
            <AppText variant="caption" className="mt-1" muted>
              Driver & fuel included
            </AppText>
          </View>
          <View className="flex-row justify-between gap-3">
            <AppText variant="body" muted>
              {copy("field")}
            </AppText>
            <AppText variant="label" className="text-right">
              {draft.fieldLabel}
            </AppText>
          </View>
          <View className="flex-row justify-between gap-3">
            <AppText variant="body" muted>
              {copy("dateTime")}
            </AppText>
            <AppText variant="label" className="text-right tabular-nums">
              {draft.preferredDateLabel}, {draft.preferredTime}
            </AppText>
          </View>
          <View className="flex-row justify-between gap-3 border-t border-border pt-4">
            <AppText variant="label">{copy("estimatedTotal")}</AppText>
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{draft.estimatedTotalInr.toLocaleString("en-IN")}
            </AppText>
          </View>
        </View>

        <Collapsible title={copy("priceDetails")} className="mt-5">
          {pricing.hours ? (
            <View className="mb-2 flex-row justify-between">
              <AppText variant="caption">
                Service (~{pricing.hours} hrs @ ₹{item.priceInr}/hr)
              </AppText>
              <AppText variant="caption" className="tabular-nums">
                ₹{pricing.subtotal.toLocaleString("en-IN")}
              </AppText>
            </View>
          ) : (
            <View className="mb-2 flex-row justify-between">
              <AppText variant="caption">Service</AppText>
              <AppText variant="caption" className="tabular-nums">
                ₹{pricing.subtotal.toLocaleString("en-IN")}
              </AppText>
            </View>
          )}
          {pricing.discount > 0 ? (
            <View className="mb-2 flex-row justify-between">
              <AppText variant="caption" className="text-primary">
                {copy("villageDiscount")}
              </AppText>
              <AppText variant="caption" className="text-primary tabular-nums">
                - ₹{pricing.discount.toLocaleString("en-IN")}
              </AppText>
            </View>
          ) : null}
          {draft.gateNote ? (
            <AppText variant="caption" className="mt-2">
              Gate note: {draft.gateNote}
            </AppText>
          ) : null}
        </Collapsible>

        <View className="mt-auto pt-8">
          {submitted ? (
            <Banner
              title={copy("requestSent")}
              message={copy("requestSentBody")}
            />
          ) : (
            <Button
              title={copy("sendRequest")}
              loading={submitting}
              onPress={submit}
            />
          )}
        </View>
      </AppScrollView>
    </ScreenRoot>
  );
}