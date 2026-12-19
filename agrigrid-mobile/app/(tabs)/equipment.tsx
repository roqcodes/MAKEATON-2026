import { useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import { Cog } from "lucide-react-native";
import { Screen, AppText, EmptyState, LoadingSkeleton } from "@/components/ui";
import { DemoModeBanner } from "@/components/system/DemoModeBanner";
import { EquipmentSearchBar } from "@/components/equipment/EquipmentSearchBar";
import { CategoryChips } from "@/components/equipment/CategoryChips";
import { EquipmentFeedCard } from "@/components/equipment/EquipmentFeedCard";
import { type EquipmentCategory } from "@/data/seed/catalog";
import { useEquipmentCatalog } from "@/hooks/useEquipmentCatalog";
import { useCopy } from "@/hooks/useCopy";

export default function EquipmentTabScreen() {
  const copy = useCopy();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EquipmentCategory>("all");
  const { items: catalog, loading, source, error, reload } = useEquipmentCatalog();
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      const catOk = category === "all" || item.category === category;
      const searchOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [query, category, catalog]);

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <Screen scroll refreshing={refreshing} onRefresh={onRefresh}>
      <AppText variant="title" className="mb-4 pt-1">
        {copy("rentMachine")}
      </AppText>
      <DemoModeBanner catalogSource={source} apiError={error} />

      <EquipmentSearchBar value={query} onChangeText={setQuery} />

      <View className="my-4">
        <CategoryChips value={category} onChange={setCategory} />
      </View>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : items.length === 0 ? (
        <EmptyState icon={Cog} title={copy("noResults")} />
      ) : (
        <View className="gap-5 pb-6">
          {items.map((item) => (
            <EquipmentFeedCard key={item.id} item={item} />
          ))}
        </View>
      )}
    </Screen>
  );
}