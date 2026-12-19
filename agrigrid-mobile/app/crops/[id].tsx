import { Alert, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react-native";
import { AppText, Button, IconButton, StatusBadge, ScreenHeader, Banner } from "@/components/ui";
import { Screen } from "@/components/ui";
import { useSeasons } from "@/hooks/useSeasons";
import { useFields } from "@/hooks/useFields";
import { useCopy } from "@/hooks/useCopy";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { resolveCatalogItem } from "@/lib/api/catalog";
import { deleteCropSeason } from "@/lib/api/seasons-live";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { colors } from "@/constants/theme";
import type { CropStage } from "@/lib/types/farm";
import { getCurrentStage } from "@/lib/farm-utils";
import { usePackages } from "@/hooks/usePackages";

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
  const { seasons, reload } = useSeasons();
  const { fields } = useFields();
  const { packages } = usePackages();
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const season = seasons.find((s) => s.id === id);
  const field = season ? fields.find((f) => f.id === season.fieldId) : undefined;
  const current = season ? getCurrentStage(season) : undefined;
  const pkgForCrop = packages.find((p) => p.crop === season?.crop);

  if (!season || !field) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>Season not found</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const bookCurrent = () => {
    void (async () => {
      const eqId = current?.catalogEquipmentId;
      if (!eqId) {
        router.push("/(tabs)/equipment");
        return;
      }
      const item = await resolveCatalogItem(eqId);
      if (item) {
        startFromEquipment(item);
        router.push("/booking/request");
      }
    })();
  };

  const removeSeason = () => {
    Alert.alert("Delete season?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteCropSeason(season.id).then(() => router.back());
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <View className="flex-row items-center gap-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <View className="flex-1">
          <AppText variant="label">{season.title}</AppText>
          <AppText variant="caption" className="tabular-nums">
            {field.label} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </View>
      </View>

      {current ? (
        <View className="mt-6 gap-4 rounded-2xl border-2 border-primary/30 bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label" className="text-primary">
              {copy("recommendedNext")}
            </AppText>
            <StatusBadge label={copy("dueSoon")} tone="warning" />
          </View>
          <AppText variant="subtitle">{current.title}</AppText>
          {current.subtitle ? (
            <AppText variant="caption" muted>
              {current.subtitle}
            </AppText>
          ) : null}
          <Button title={copy("bookEquipment")} size="lg" onPress={bookCurrent} />
        </View>
      ) : null}

      <AppText variant="subtitle" className="mb-4 mt-8">
        {copy("allStages")}
      </AppText>
      <View className="rounded-2xl border-2 border-border bg-surface p-4">
        {season.stages.map((stage, index) => (
          <View
            key={stage.id}
            className={`flex-row items-center gap-3 py-3 ${index < season.stages.length - 1 ? "border-b border-border" : ""}`}
          >
            <StageIcon status={stage.status} />
            <View className="flex-1">
              <AppText variant="label">{stage.title}</AppText>
              <AppText variant="caption" muted>
                {stage.subtitle}
              </AppText>
            </View>
            {stage.bookingId ? (
              <Button title="View" variant="ghost" size="sm" onPress={() => router.push(`/booking/${stage.bookingId}`)} />
            ) : null}
          </View>
        ))}
      </View>

      {pkgForCrop ? (
        <Button
          title={copy("packageCatalogue")}
          variant="secondary"
          className="mt-6"
          onPress={() => router.push({ pathname: "/packages/[id]", params: { id: pkgForCrop.id, seasonId: season.id } })}
        />
      ) : null}

      <Button title="Delete season" variant="ghost" className="mt-8" onPress={removeSeason} />
    </Screen>
  );
}