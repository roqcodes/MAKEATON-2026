import { View } from "react-native";
import { Cog } from "lucide-react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AppText,
  Button,
  Collapsible,
  EmptyState,
  Screen,
  StackHeader,
  StatusBadge,
} from "@/components/ui";
import { formatUnit } from "@/data/seed/catalog";
import { useCatalogItem } from "@/hooks/useCatalogItem";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const { item, loading } = useCatalogItem(id);

  if (loading && !item) {
    return (
      <Screen>
        <AppText muted>Loading…</AppText>
      </Screen>
    );
  }

  if (!item) {
    return (
      <Screen contentClassName="grow">
        <StackHeader title={copy("equipmentDetails")} />
        <EmptyState
          icon={Cog}
          title="Equipment not found"
          actionLabel="Back"
          onAction={() => router.back()}
          fill
        />
      </Screen>
    );
  }

  const book = () => {
    if (!item.available) return;
    startFromEquipment(item);
    router.push("/booking/request");
  };

  return (
    <Screen scroll>
      <StackHeader title={copy("equipmentDetails")} />

      <View className="overflow-hidden rounded-2xl border-2 border-border">
        <Image source={{ uri: item.imageUrl }} style={{ width: "100%", height: 240 }} contentFit="cover" />
      </View>

      <AppText variant="title" className="mt-6">
        {item.name}
      </AppText>
      <AppText variant="body" muted className="mt-2">
        {item.summary}
      </AppText>

      {!item.available ? <StatusBadge className="mt-3" label={copy("busy")} tone="warning" /> : null}

      <View className="mt-5 flex-row items-center justify-between gap-3 rounded-2xl border-2 border-border bg-surface p-5">
        <View>
          <AppText variant="caption" muted>
            {copy("rentalRate")}
          </AppText>
          <AppText variant="subtitle" className="mt-1 text-primary tabular-nums">
            ₹{item.priceInr.toLocaleString("en-IN")}
            <AppText variant="caption" muted>
              {formatUnit(item.unit, lang)}
            </AppText>
          </AppText>
        </View>
        {item.acreEstimateInr ? (
          <View className="rounded-full bg-background px-3 py-1.5">
            <AppText variant="caption" className="tabular-nums">
              ~₹{item.acreEstimateInr.toLocaleString("en-IN")} / acre
            </AppText>
          </View>
        ) : null}
      </View>

      <Collapsible title={copy("machineDetails")} className="mt-5">
        {item.details.map((line) => (
          <AppText key={line} variant="caption" className="mb-2">
            · {line}
          </AppText>
        ))}
      </Collapsible>

      <Button
        title={item.available ? copy("bookMachine") : copy("unavailableBook")}
        size="lg"
        className="mt-6"
        disabled={!item.available}
        onPress={book}
      />
    </Screen>
  );
}