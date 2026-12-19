import { View } from "react-native";
import { useRouter } from "expo-router";
import { Screen, AppText, Button, Card } from "@/components/ui";
import { useFarmStore } from "@/stores/useFarmStore";
import { useCopy } from "@/hooks/useCopy";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";

export default function FieldsListScreen() {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const fields = useFarmStore((s) => s.fields);

  return (
    <Screen scroll>
      <Button title={copy("addField")} className="mb-4" onPress={() => router.push("/fields/new")} />
      {fields.map((field) => (
        <Card key={field.id} className="mb-3" onPress={() => router.push(`/fields/${field.id}`)}>
          <AppText variant="subtitle">{field.label}</AppText>
          <AppText variant="caption" className="mt-1 tabular-nums">
            {field.cropName} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
          </AppText>
        </Card>
      ))}
      {fields.length === 0 ? (
        <View className="py-8">
          <AppText variant="caption" muted className="text-center">
            No fields registered
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}