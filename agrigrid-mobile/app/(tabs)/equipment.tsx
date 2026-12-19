import { useMemo, useState } from "react";
import { View } from "react-native";
import { Cog } from "lucide-react-native";
import { Screen, ScreenHeader, EmptyState, LoadingSkeleton, Banner } from "@/components/ui";
import { EquipmentSearchBar } from "@/components/equipment/EquipmentSearchBar";
import { CategoryChips } from "@/components/equipment/CategoryChips";
import { EquipmentFeedCard } from "@/components/equipment/EquipmentFeedCard";
import { type EquipmentCategory } from "@/lib/types/catalog";
import { useEquipmentCatalog } from "@/hooks/useEquipmentCatalog";
import { useCopy } from "@/hooks/useCopy";

export default function EquipmentTabScreen() {
  const copy = useCopy();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EquipmentCategory>("all");
  const { items: catalog, loading, error, reload } = useEquipmentCatalog();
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
      <ScreenHeader icon={Cog} title={copy("rentMachine")} />

      {error && catalog.length > 0 ? (
        <Banner title="Could not refresh fleet" message={error} className="mb-3" />
      ) : null}

      <EquipmentSearchBar value={query} onChangeText={setQuery} />

      <View className="my-4">
        <CategoryChips value={category} onChange={setCategory} />
      </View>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : catalog.length === 0 ? (
        <EmptyState
          icon={Cog}
          title="No fleet loaded"
          description={
            error ??
            "Machines from the admin Fleet module appear here after Supabase is configured. Pull down to refresh."
          }
          fill
        />
      ) : items.length === 0 ? (
        <EmptyState icon={Cog} title={copy("noResults")} description={copy("rentMachineSubtitle")} fill />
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