import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, Input } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { getCatalogItem } from "@/data/seed/catalog";
import { useFarmStore } from "@/stores/useFarmStore";
import { estimateBookingTotal } from "@/lib/booking-pricing";
import { cn } from "@/lib/utils";

const dateOptions = [
  { id: "d1", label: "24 Jun, 7:00 AM" },
  { id: "d2", label: "25 Jun, 6:30 AM" },
  { id: "d3", label: "26 Jun, 7:00 AM" },
];

export default function BookingRequestScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const { draft, patch } = useBookingDraftStore();

  const farmFields = useFarmStore((s) => s.fields);
  const item = draft.equipmentId ? getCatalogItem(draft.equipmentId) : undefined;
  const [fieldId, setFieldId] = useState(draft.fieldId ?? farmFields[0]?.id ?? "");
  const [dateId, setDateId] = useState(dateOptions[0].id);
  const [gateNote, setGateNote] = useState(draft.gateNote ?? "");
  const [error, setError] = useState<string | null>(null);

  const selectedField = farmFields.find((f) => f.id === fieldId);
  const selectedDate = dateOptions.find((d) => d.id === dateId)!;

  const pricing = useMemo(() => {
    if (!item || !selectedField) return null;
    return estimateBookingTotal(item, selectedField.areaAcres);
  }, [item, selectedField]);

  if (!item) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>Select equipment first</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const continueToConfirm = () => {
    if (!selectedField) {
      setError(copy("selectField"));
      return;
    }
    if (!pricing) return;
    setError(null);
    patch({
      fieldId: selectedField.id,
      fieldLabel: `${selectedField.label} · ${selectedField.areaAcres} Acres`,
      fieldAcres: selectedField.areaAcres,
      preferredDateLabel: selectedDate.label.split(",")[0] ?? selectedDate.label,
      preferredTime: selectedDate.label.split(",")[1]?.trim() ?? "7:00 AM",
      gateNote: gateNote.trim() || undefined,
      estimatedTotalInr: pricing.total,
    });
    router.push("/booking/confirm");
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("scheduleBooking")}</AppText>
        <AppText variant="caption" muted>
          {copy("step2of3")}
        </AppText>
      </View>

      <AppScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <AppText variant="subtitle">{item.name}</AppText>
        <AppText variant="caption" className="mt-2" muted>
          {item.summary}
        </AppText>

        <AppText variant="label" className="mb-2 mt-6">
          {copy("field")}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {farmFields.map((field) => {
            const selected = fieldId === field.id;
            return (
              <Pressable
                key={field.id}
                onPress={() => setFieldId(field.id)}
                className={cn(
                  "rounded-full border px-4 py-2.5",
                  selected ? "border-primary bg-primary/10" : "border-border bg-surface",
                )}
              >
                <AppText variant="label" className={selected ? "text-primary" : undefined}>
                  {field.label} · {field.areaAcres} ac
                </AppText>
              </Pressable>
            );
          })}
        </View>
        {error ? (
          <AppText variant="caption" className="mt-2 text-danger">
            {error}
          </AppText>
        ) : null}

        <AppText variant="label" className="mb-2 mt-6">
          {copy("dateTime")}
        </AppText>
        <View className="gap-2">
          {dateOptions.map((d) => {
            const selected = dateId === d.id;
            return (
              <Pressable
                key={d.id}
                onPress={() => setDateId(d.id)}
                className={cn(
                  "rounded-lg border px-4 py-3",
                  selected ? "border-primary bg-primary/10" : "border-border bg-surface",
                )}
              >
                <AppText variant="body" className={selected ? "text-primary" : undefined}>
                  {d.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <Input
          className="mt-6"
          label={copy("gateNote")}
          value={gateNote}
          onChangeText={setGateNote}
          placeholder="Enter via east canal road gate"
        />

        {pricing ? (
          <View className="mt-6 rounded-lg border border-border bg-surface p-4">
            <AppText variant="caption" muted>
              {copy("estimatedTotal")}
            </AppText>
            <AppText variant="subtitle" className="mt-1 text-primary tabular-nums">
              ₹{pricing.total.toLocaleString("en-IN")}
            </AppText>
          </View>
        ) : null}

        <Button
          title={copy("continueReview")}
          className="mt-8"
          onPress={continueToConfirm}
        />
      </AppScrollView>
    </ScreenRoot>
  );
}