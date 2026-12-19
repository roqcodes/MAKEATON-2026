import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { AppText, Button, Card } from "@/components/ui";
import type { FarmField } from "@/stores/useFarmStore";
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

type FieldFarmCardProps = {
  field: FarmField;
};

export function FieldFarmCard({ field }: FieldFarmCardProps) {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const seasons = useFarmStore((s) => s.seasons);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const season = getActiveSeasonForField(seasons, field.id);
  const stage = getCurrentStage(season);

  const bookStage = () => {
    const eqId = stage?.catalogEquipmentId;
    const item = eqId ? getCatalogItem(eqId) : undefined;
    if (item) {
      startFromEquipment(item);
      router.push("/booking/request");
    } else {
      router.push("/(tabs)/equipment");
    }
  };

  return (
    <Card className="overflow-hidden p-0">
      <Image
        source={{ uri: field.imageUrl }}
        style={{ width: "100%", height: 176 }}
        contentFit="cover"
        onTouchEnd={() => router.push(`/fields/${field.id}`)}
      />
      <View className="gap-3 p-5">
        <View>
          <AppText variant="subtitle">{field.label}</AppText>
          <AppText variant="caption" className="mt-1 tabular-nums">
            {field.cropName} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </View>

        {stage ? (
          <AppText variant="label" className="text-primary">
            {stage.title.replace(/^\d+\.\s*/, "Next: ")}
          </AppText>
        ) : (
          <AppText variant="caption" muted>
            Add a crop season for machinery reminders
          </AppText>
        )}

        <View className="flex-row items-center gap-2">
          {stage?.catalogEquipmentId ? (
            <Button title={copy("book")} className="flex-1" onPress={bookStage} />
          ) : null}
          {season ? (
            <Button
              title={copy("timeline")}
              variant="ghost"
              onPress={() => router.push(`/crops/${season.id}`)}
              textClassName="text-primary"
              className="flex-row items-center gap-1 px-2"
            />
          ) : (
            <ChevronRight size={20} color={colors.primary} />
          )}
        </View>
      </View>
    </Card>
  );
}