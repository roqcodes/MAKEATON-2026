import { View, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ChevronRight } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AppText,
  Button,
  Collapsible,
  IconButton,
  StatusBadge,
} from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import {
  getActiveSeasonForField,
  getCurrentStage,
  useFarmStore,
} from "@/stores/useFarmStore";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { useCopy } from "@/hooks/useCopy";
import { getCatalogItem } from "@/data/seed/catalog";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { colors } from "@/constants/theme";

export default function FieldDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const insets = useSafeAreaInsets();
  const fields = useFarmStore((s) => s.fields);
  const seasons = useFarmStore((s) => s.seasons);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const field = fields.find((f) => f.id === id);
  const season = field ? getActiveSeasonForField(seasons, field.id) : undefined;
  const stage = getCurrentStage(season);

  if (!field) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Field not found</AppText>
      </View>
    );
  }

  const book = () => {
    const item = stage?.catalogEquipmentId
      ? getCatalogItem(stage.catalogEquipmentId)
      : undefined;
    if (item) {
      startFromEquipment(item);
      router.push("/booking/request");
    }
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("fieldDetails")}</AppText>
        <Pressable
          onPress={() => router.push(`/fields/${field.id}/edit`)}
          className="rounded-full border border-border bg-surface px-3.5 py-2"
        >
          <AppText variant="label">{copy("edit")}</AppText>
        </Pressable>
      </View>

      <AppScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
      >
        <View className="overflow-hidden rounded-lg border border-border">
          <Image source={{ uri: field.imageUrl }} style={{ width: "100%", height: 192 }} contentFit="cover" />
          <View className="gap-1 p-5">
            <AppText variant="title">{field.label}</AppText>
            <AppText variant="caption" className="tabular-nums">
              {formatArea(field.areaAcres, field.enteredBigha, lang)} · {field.cropName}
            </AppText>
          </View>
        </View>

        {stage ? (
          <View className="mt-6 gap-4 rounded-lg border border-border bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <AppText variant="label" className="text-primary">
                {copy("recommendedNext")}
              </AppText>
              <StatusBadge label={copy("dueSoon")} tone="warning" />
            </View>
            <AppText variant="subtitle">{stage.title.replace(/^\d+\.\s*/, "")}</AppText>
            <AppText variant="caption" muted>
              {stage.subtitle}
            </AppText>
            {stage.catalogEquipmentId ? (
              <Button title={copy("bookSeedDrill")} onPress={book} />
            ) : null}
          </View>
        ) : null}

        {season ? (
          <Pressable
            onPress={() => router.push(`/crops/${season.id}`)}
            className="mt-4 flex-row items-center justify-between rounded-lg bg-background p-4"
          >
            <View className="flex-1 pr-2">
              <AppText variant="label">{copy("fullTimeline")}</AppText>
              <AppText variant="caption" className="mt-1">
                {copy("seasonalPackageHint")}
              </AppText>
            </View>
            <ChevronRight color={colors.primary} size={22} />
          </Pressable>
        ) : null}

        <Collapsible title={copy("soilAccess")} className="mt-4">
          {field.village ? <AppText variant="caption">· {field.village}</AppText> : null}
          {field.soilNote ? <AppText variant="caption">· {field.soilNote}</AppText> : null}
          {field.accessNote ? <AppText variant="caption">· {field.accessNote}</AppText> : null}
        </Collapsible>
      </AppScrollView>
    </ScreenRoot>
  );
}