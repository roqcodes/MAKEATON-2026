import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { AppText, Button, Card, StatusBadge } from "@/components/ui";
import type { CatalogItem } from "@/lib/types/catalog";
import { formatUnit } from "@/lib/types/catalog";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";

type EquipmentFeedCardProps = {
  item: CatalogItem;
};

export function EquipmentFeedCard({ item }: EquipmentFeedCardProps) {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const openDetail = () => router.push(`/equipment/${item.id}`);

  const onBook = () => {
    if (!item.available) return;
    startFromEquipment(item);
    router.push(`/equipment/${item.id}`);
  };

  return (
    <Card className="overflow-hidden border-2 border-border p-0" onPress={openDetail}>
      <Image
        source={{ uri: item.imageUrl }}
        style={{ width: "100%", height: 192 }}
        contentFit="cover"
        transition={200}
      />
      <View className="gap-3 p-5">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <AppText variant="subtitle">{item.name}</AppText>
            <AppText variant="caption" className="mt-1">
              {item.summary}
            </AppText>
          </View>
          <StatusBadge
            label={item.available ? copy("available") : copy("busy")}
            tone={item.available ? "success" : "warning"}
          />
        </View>
        <View className="flex-row items-center justify-between gap-3 pt-1">
          <AppText variant="subtitle" className="tabular-nums">
            ₹{item.priceInr.toLocaleString("en-IN")}
            <AppText variant="caption" muted>
              {formatUnit(item.unit, lang)}
            </AppText>
          </AppText>
          <Button
            title={copy("book")}
            size="sm"
            disabled={!item.available}
            onPress={onBook}
          />
        </View>
      </View>
    </Card>
  );
}
