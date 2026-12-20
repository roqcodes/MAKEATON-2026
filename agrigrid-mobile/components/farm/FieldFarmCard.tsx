import { View } from "react-native";
import { useRouter } from "expo-router";
import { AppText, Button, Card } from "@/components/ui";
import type { FarmField } from "@/lib/types/farm";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";
import { useCopy } from "@/hooks/useCopy";

type FieldFarmCardProps = {
  field: FarmField;
};

export function FieldFarmCard({ field }: FieldFarmCardProps) {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);

  return (
    <Card className="overflow-hidden border-2 border-border p-0" onPress={() => router.push(`/fields/${field.id}`)}>
      <View className="gap-3 p-5">
        <View>
          <AppText variant="subtitle">{field.label}</AppText>
          <AppText variant="caption" className="mt-1 tabular-nums">
            {field.cropName} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </View>

        <View className="flex-row gap-2">
          <Button
            title={copy("book")}
            className="flex-1"
            size="sm"
            onPress={() => router.push("/(tabs)/equipment")}
          />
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
