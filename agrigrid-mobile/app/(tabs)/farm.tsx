import { View } from "react-native";
import { useRouter } from "expo-router";
import { Screen, AppText, Button, EmptyState } from "@/components/ui";
import { FieldFarmCard } from "@/components/farm/FieldFarmCard";
import { useFarmStore } from "@/stores/useFarmStore";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { Leaf } from "lucide-react-native";

export default function FarmTabScreen() {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const fields = useFarmStore((s) => s.fields);

  const totalAcres =
    Math.round(fields.reduce((sum, f) => sum + f.areaAcres, 0) * 10) / 10;

  return (
    <Screen scroll padded={false}>
      <View className="flex-row items-start justify-between gap-3 px-4 pb-3 pt-2">
        <View className="flex-1">
          <AppText variant="title">{copy("myFarm")}</AppText>
          <AppText variant="caption" className="mt-1 tabular-nums">
            {fields.length} {copy("fieldsCount")} · {totalAcres}{" "}
            {lang === "hi" ? "एकड़" : "Acres"}
          </AppText>
        </View>
        <Button
          title={copy("addField")}
          size="sm"
          onPress={() => router.push("/fields/new")}
          className="flex-row gap-1 px-3"
        />
      </View>

      <View className="gap-5 px-4 pb-8">
        {fields.length === 0 ? (
          <EmptyState
            icon={Leaf}
            title="No fields yet"
            description="Register your first field with bigha or acre area."
            actionLabel={copy("addField")}
            onAction={() => router.push("/fields/new")}
          />
        ) : (
          fields.map((field) => <FieldFarmCard key={field.id} field={field} />)
        )}

        <Button
          title={copy("cropSeasons")}
          variant="secondary"
          onPress={() => router.push("/crops")}
        />
      </View>
    </Screen>
  );
}