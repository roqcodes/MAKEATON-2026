import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { AppText, Button, Card } from "@/components/ui";
import type { CropSeason, FarmField } from "@/lib/types/farm";
import { getActiveSeasonForField, getCurrentStage, seasonProgress } from "@/lib/farm-utils";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { useCopy } from "@/hooks/useCopy";
import { resolveCatalogItem } from "@/lib/api/catalog";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";

type FieldFarmCardProps = {
  field: FarmField;
  seasons: CropSeason[];
};

export function FieldFarmCard({ field, seasons }: FieldFarmCardProps) {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const season = getActiveSeasonForField(seasons, field.id);
  const stage = getCurrentStage(season);
  const progress = season ? seasonProgress(season) : 0;

  const bookStage = () => {
    void (async () => {
      const eqId = stage?.catalogEquipmentId;
      if (eqId) {
        const item = await resolveCatalogItem(eqId);
        if (item) {
          startFromEquipment(item);
          router.push("/booking/request");
          return;
        }
      }
      router.push("/(tabs)/equipment");
    })();
  };

  return (
    <Card className="overflow-hidden border-2 border-border p-0" onPress={() => router.push(`/fields/${field.id}`)}>
      <Image source={{ uri: field.imageUrl }} style={{ width: "100%", height: 160 }} contentFit="cover" />
      <View className="gap-3 p-5">
        <View>
          <AppText variant="subtitle">{field.label}</AppText>
          <AppText variant="caption" className="mt-1 tabular-nums">
            {field.cropName} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </View>

        {season ? (
          <View>
            <View className="h-2 overflow-hidden rounded-full bg-border">
              <View className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
            </View>
            <AppText variant="caption" className="mt-2 text-primary">
              {stage?.title.replace(/^\d+\.\s*/, "") ?? season.title}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" muted>
            Add a crop season for machinery reminders
          </AppText>
        )}

        <View className="flex-row gap-2">
          <Button title={copy("book")} className="flex-1" size="sm" onPress={bookStage} />
          <Button
            title="View"
            variant="secondary"
            size="sm"
            className="flex-1"
            onPress={() => router.push(`/fields/${field.id}`)}
          />
        </View>
      </View>
    </Card>
  );
}