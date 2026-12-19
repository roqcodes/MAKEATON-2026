import { useCallback, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { Leaf } from "lucide-react-native";
import { Screen, ScreenHeader, Button, EmptyState, LoadingSkeleton } from "@/components/ui";
import { FieldFarmCard } from "@/components/farm/FieldFarmCard";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useFields } from "@/hooks/useFields";
import { useSeasons } from "@/hooks/useSeasons";

export default function FarmTabScreen() {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const { fields, loading, reload: reloadFields } = useFields();
  const { seasons, reload: reloadSeasons } = useSeasons();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void reloadFields();
      void reloadSeasons();
    }, [reloadFields, reloadSeasons]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([reloadFields(), reloadSeasons()]);
    setRefreshing(false);
  };

  const totalAcres = Math.round(fields.reduce((sum, f) => sum + f.areaAcres, 0) * 10) / 10;
  const activeSeasons = seasons.filter((s) => s.status === "active").length;
  const acreLabel = lang === "hi" ? "एकड़" : "Acres";

  return (
    <Screen scroll refreshing={refreshing} onRefresh={onRefresh}>
      <ScreenHeader
        icon={Leaf}
        title={copy("myFarm")}
        kpis={[
          { label: copy("fieldsCount"), value: String(fields.length) },
          { label: acreLabel, value: String(totalAcres) },
          { label: "Seasons", value: String(activeSeasons) },
        ]}
        trailing={
          <Button title={copy("addField")} size="sm" onPress={() => router.push("/fields/new")} />
        }
      />

      <View className="gap-5 pb-8">
        {loading ? (
          <LoadingSkeleton lines={4} />
        ) : fields.length === 0 ? (
          <EmptyState
            icon={Leaf}
            title="No fields yet"
            description="Register your first field with bigha or acre area."
            actionLabel={copy("addField")}
            onAction={() => router.push("/fields/new")}
            fill
          />
        ) : (
          fields.map((field) => (
            <FieldFarmCard key={field.id} field={field} seasons={seasons} />
          ))
        )}
      </View>
    </Screen>
  );
}