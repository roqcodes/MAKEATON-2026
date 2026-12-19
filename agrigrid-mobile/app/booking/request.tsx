import { useMemo, useState } from "react";
import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, ChoiceChip, IconButton, Input, EmptyState } from "@/components/ui";
import { KeyboardAvoidingScreen } from "@/components/layout/KeyboardAvoidingScreen";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useCopy } from "@/hooks/useCopy";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { useCatalogItem } from "@/hooks/useCatalogItem";
import { useFields } from "@/hooks/useFields";
import { estimateBookingTotal } from "@/lib/booking-pricing";
import { nextBookingDates, TIME_WINDOWS } from "@/lib/booking-schedule";
import { Leaf } from "lucide-react-native";

const dateOptions = nextBookingDates(14);

export default function BookingRequestScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const { draft, patch } = useBookingDraftStore();
  const { fields: farmFields } = useFields();
  const { item, loading: catalogLoading } = useCatalogItem(draft.equipmentId);

  const [fieldId, setFieldId] = useState(draft.fieldId ?? farmFields[0]?.id ?? "");
  const [dateIso, setDateIso] = useState(draft.preferredDateIso ?? dateOptions[0]?.iso ?? "");
  const [timeWindow, setTimeWindow] = useState(draft.preferredTimeWindow ?? TIME_WINDOWS[0].id);
  const [gateNote, setGateNote] = useState(draft.gateNote ?? "");
  const [error, setError] = useState<string | null>(null);

  const selectedField = farmFields.find((f) => f.id === fieldId);
  const selectedDate = dateOptions.find((d) => d.iso === dateIso);
  const selectedWindow = TIME_WINDOWS.find((t) => t.id === timeWindow);

  const pricing = useMemo(() => {
    if (!item || !selectedField) return null;
    return estimateBookingTotal(item, selectedField.areaAcres);
  }, [item, selectedField]);

  if (catalogLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!item) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>Select equipment first</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const continueToConfirm = () => {
    if (farmFields.length === 0) {
      setError("Add a field under My Farm first");
      return;
    }
    if (!selectedField || !selectedDate || !selectedWindow) {
      setError(copy("selectField"));
      return;
    }
    if (!pricing) return;
    setError(null);
    patch({
      fieldId: selectedField.id,
      fieldLabel: `${selectedField.label} · ${selectedField.areaAcres} Acres`,
      fieldAcres: selectedField.areaAcres,
      preferredDateLabel: selectedDate.label,
      preferredDateIso: selectedDate.iso,
      preferredTime: selectedWindow.label,
      preferredTimeWindow: selectedWindow.id,
      gateNote: gateNote.trim() || undefined,
      estimatedTotalInr: pricing.total,
    });
    router.push("/booking/confirm");
  };

  return (
    <KeyboardAvoidingScreen className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Go back" onPress={() => router.back()} />
        <AppText variant="label">{copy("scheduleBooking")}</AppText>
        <AppText variant="caption" muted>
          {copy("step2of3")}
        </AppText>
      </View>

      <AppScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + (keyboardInset > 0 ? keyboardInset : 24),
        }}
        keyboardShouldPersistTaps="handled"
      >
        <AppText variant="subtitle">{item.name}</AppText>
        <AppText variant="caption" className="mt-2" muted>
          {item.summary}
        </AppText>

        <AppText variant="label" className="mb-2 mt-6">
          {copy("field")}
        </AppText>
        {farmFields.length === 0 ? (
          <EmptyState
            icon={Leaf}
            title="No fields yet"
            description="Add a field before scheduling machinery."
            actionLabel={copy("addField")}
            onAction={() => router.push("/fields/new")}
            fill
          />
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {farmFields.map((field) => (
              <ChoiceChip
                key={field.id}
                label={`${field.label} · ${field.areaAcres} ac`}
                selected={fieldId === field.id}
                onPress={() => setFieldId(field.id)}
              />
            ))}
          </View>
        )}
        {error ? (
          <AppText variant="caption" className="mt-2 text-danger">
            {error}
          </AppText>
        ) : null}

        <AppText variant="label" className="mb-2 mt-6">
          {copy("dateTime")}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {dateOptions.map((d) => (
            <ChoiceChip
              key={d.iso}
              label={d.label}
              selected={dateIso === d.iso}
              shape="rounded"
              onPress={() => setDateIso(d.iso)}
            />
          ))}
        </View>

        <AppText variant="label" className="mb-2 mt-4">
          Time window
        </AppText>
        <View className="gap-2">
          {TIME_WINDOWS.map((t) => (
            <ChoiceChip
              key={t.id}
              label={t.label}
              selected={timeWindow === t.id}
              shape="rounded"
              className="w-full"
              onPress={() => setTimeWindow(t.id)}
            />
          ))}
        </View>

        <Input
          className="mt-6"
          label={copy("gateNote")}
          value={gateNote}
          onChangeText={setGateNote}
          placeholder="Enter via east canal road gate"
        />

        {pricing ? (
          <View className="mt-6 rounded-2xl border-2 border-primary/20 bg-primary/10 p-5">
            <AppText variant="caption" muted>
              {copy("estimatedTotal")}
            </AppText>
            <AppText variant="title" className="mt-1 text-primary tabular-nums">
              ₹{pricing.total.toLocaleString("en-IN")}
            </AppText>
          </View>
        ) : null}

        <Button title={copy("continueReview")} size="lg" className="mt-8" onPress={continueToConfirm} />
      </AppScrollView>
    </KeyboardAvoidingScreen>
  );
}