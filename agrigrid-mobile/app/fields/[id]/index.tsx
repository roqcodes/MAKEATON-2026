import { useEffect, useState } from "react";
import { View, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ChevronRight } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, Collapsible, IconButton, StatusBadge } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { getActiveSeasonForField, getCurrentStage } from "@/lib/farm-utils";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { useCopy } from "@/hooks/useCopy";
import { useFields } from "@/hooks/useFields";
import { useSeasons } from "@/hooks/useSeasons";
import { useFarmerBookings } from "@/hooks/useFarmerBookings";
import { resolveCatalogItem } from "@/lib/api/catalog";
import type { CatalogItem } from "@/lib/types/catalog";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { colors } from "@/constants/theme";

export default function FieldDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const insets = useSafeAreaInsets();
  const { fields, loading: fieldsLoading, error: fieldsError, reload: reloadFields } = useFields();
  const { seasons } = useSeasons();
  const { bookings } = useFarmerBookings();
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);
  const patchDraft = useBookingDraftStore((s) => s.patch);

  const field = fields.find((f) => f.id === id);
  const season = field ? getActiveSeasonForField(seasons, field.id) : undefined;
  const stage = getCurrentStage(season);
  const fieldBookings = bookings.filter((b) => b.fieldLabel === field?.label).slice(0, 3);

  const [stageItem, setStageItem] = useState<CatalogItem | undefined>();

  useEffect(() => {
    if (!stage?.catalogEquipmentId) {
      setStageItem(undefined);
      return;
    }
    void resolveCatalogItem(stage.catalogEquipmentId).then(setStageItem);
  }, [stage?.catalogEquipmentId]);

  if (!field && !fieldsLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText variant="body" className="text-center">
          Field not found
        </AppText>
        <Button title="Retry" variant="secondary" className="mt-4" onPress={() => void reloadFields()} />
        <Button title="Back" className="mt-2" onPress={() => router.back()} />
      </View>
    );
  }

  if (!field) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  const bookStage = () => {
    if (!stageItem || !field) return;
    startFromEquipment(stageItem);
    patchDraft({
      fieldId: field.id,
      fieldLabel: field.label,
      fieldAcres: field.areaAcres,
    });
    router.push("/booking/request");
  };

  const bookMachine = () => router.push("/(tabs)/equipment");

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-1">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{copy("fieldDetails")}</AppText>
        <Button
          title={copy("edit")}
          variant="secondary"
          size="sm"
          onPress={() => router.push(`/fields/${field.id}/edit`)}
        />
      </View>

      <AppScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
      >
        {fieldsError ? (
          <AppText variant="caption" className="mb-2 text-danger">
            {fieldsError}
          </AppText>
        ) : null}

        <View className="overflow-hidden rounded-2xl border-2 border-border bg-surface">
          <Image source={{ uri: field.imageUrl }} style={{ width: "100%", height: 192 }} contentFit="cover" />
          <View className="gap-1 p-5">
            <AppText variant="title">{field.label}</AppText>
            <AppText variant="caption" className="tabular-nums">
              {formatArea(field.areaAcres, field.enteredBigha, lang)} · {field.cropName}
            </AppText>
            {field.village ? (
              <AppText variant="caption" muted>
                {field.village}
              </AppText>
            ) : null}
          </View>
        </View>

        <View className="mt-4 flex-row gap-2">
          <Button title={copy("bookMachine")} size="md" className="flex-1" onPress={bookMachine} />
          <Button
            title={copy("newSeason")}
            variant="secondary"
            size="md"
            className="flex-1"
            onPress={() => router.push("/crops/new")}
          />
        </View>

        {stage ? (
          <View className="mt-6 gap-4 rounded-2xl border-2 border-border bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <AppText variant="label" className="text-primary">
                {copy("recommendedNext")}
              </AppText>
              <StatusBadge label={copy("dueSoon")} tone="warning" />
            </View>
            <AppText variant="subtitle">{stage.title.replace(/^\d+\.\s*/, "")}</AppText>
            {stage.subtitle ? (
              <AppText variant="caption" muted>
                {stage.subtitle}
              </AppText>
            ) : null}
            {stageItem ? <Button title={copy("bookSeedDrill")} onPress={bookStage} /> : null}
          </View>
        ) : null}

        {season ? (
          <Pressable
            onPress={() => router.push(`/crops/${season.id}`)}
            className="mt-4 flex-row items-center justify-between rounded-2xl border-2 border-border bg-surface p-5"
          >
            <View className="flex-1 pr-2">
              <AppText variant="label">{copy("fullTimeline")}</AppText>
              <AppText variant="caption" className="mt-1">
                {season.title} · {season.season}
              </AppText>
            </View>
            <ChevronRight color={colors.primary} size={22} />
          </Pressable>
        ) : null}

        {fieldBookings.length > 0 ? (
          <Collapsible title="Upcoming on this field" className="mt-4">
            {fieldBookings.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => router.push({ pathname: "/booking/[id]", params: { id: b.id } })}
                className="mb-2 rounded-xl border border-border bg-surface p-3"
              >
                <AppText variant="label">{b.title}</AppText>
                <AppText variant="caption" muted>
                  {b.scheduleShort}
                </AppText>
              </Pressable>
            ))}
          </Collapsible>
        ) : null}

        {(field.soilNote || field.accessNote) && (
          <Collapsible title="Field notes" className="mt-4">
            {field.soilNote ? <AppText variant="body">Soil: {field.soilNote}</AppText> : null}
            {field.accessNote ? (
              <AppText variant="body" className="mt-2">
                Access: {field.accessNote}
              </AppText>
            ) : null}
          </Collapsible>
        )}
      </AppScrollView>
      </View>
    </ScreenRoot>
  );
}