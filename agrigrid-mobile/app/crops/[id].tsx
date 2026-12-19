import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, StatusBadge } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useFarmStore } from "@/stores/useFarmStore";
import { useCopy } from "@/hooks/useCopy";
import { getCatalogItem } from "@/data/seed/catalog";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { colors } from "@/constants/theme";
import type { CropStage } from "@/data/seed/lifecycle";

function StageIcon({ status }: { status: CropStage["status"] }) {
  if (status === "booked" || status === "completed") {
    return <CheckCircle2 size={22} color={colors.primary} fill={colors.primary} />;
  }
  if (status === "current") {
    return <Circle size={22} color={colors.primary} strokeWidth={2.5} />;
  }
  return <Circle size={22} color={colors.border} />;
}

export default function CropLifecycleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const insets = useSafeAreaInsets();
  const seasons = useFarmStore((s) => s.seasons);
  const fields = useFarmStore((s) => s.fields);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const season = seasons.find((s) => s.id === id);
  const field = season ? fields.find((f) => f.id === season.fieldId) : undefined;
  const current = season?.stages.find((s) => s.status === "current");

  if (!season || !field) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Season not found</AppText>
      </View>
    );
  }

  const bookCurrent = () => {
    const item = current?.catalogEquipmentId
      ? getCatalogItem(current.catalogEquipmentId)
      : undefined;
    if (item) {
      startFromEquipment(item);
      router.push("/booking/request");
    }
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <View className="flex-1 items-center px-2">
          <AppText variant="label">{season.title}</AppText>
          <AppText variant="caption" className="tabular-nums">
            {field.label} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </View>
        <View className="w-11" />
      </View>

      <AppScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
        {current ? (
          <View className="mb-6 gap-4 rounded-lg border border-primary/30 bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <AppText variant="label" className="text-primary">
                {current.subtitle.split("·")[0]?.trim() ?? copy("recommendedNext")}
              </AppText>
              <StatusBadge label={copy("dueSoon")} tone="warning" />
            </View>
            <AppText variant="subtitle">{current.title.replace(/^\d+\.\s*/, "")}</AppText>
            <AppText variant="caption" muted>
              {current.subtitle}
            </AppText>
            {current.catalogEquipmentId ? (
              <Button title={copy("bookSeedDrill")} onPress={bookCurrent} />
            ) : null}
          </View>
        ) : null}

        <View className="rounded-lg border border-border bg-surface p-5">
          <AppText variant="subtitle" className="mb-4">
            {copy("allStages")}
          </AppText>
          {season.stages.map((stage, index) => (
            <View
              key={stage.id}
              className={`flex-row items-center justify-between gap-3 py-3 ${
                index < season.stages.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <View className="flex-1 flex-row items-center gap-3">
                <StageIcon status={stage.status} />
                <View className="flex-1">
                  <AppText variant="label">{stage.title}</AppText>
                  <AppText variant="caption" muted>
                    {stage.subtitle}
                  </AppText>
                </View>
              </View>
              {stage.status === "booked" ? (
                <AppText variant="caption" className="text-primary">
                  Booked
                </AppText>
              ) : null}
            </View>
          ))}
        </View>

        <Button
          title={copy("packageCatalogue")}
          variant="secondary"
          className="mt-6"
          onPress={() =>
            router.push({
              pathname: "/packages/[id]",
              params: { id: "pkg-soybean-kharif", seasonId: season.id },
            })
          }
        />
      </AppScrollView>
    </ScreenRoot>
  );
}