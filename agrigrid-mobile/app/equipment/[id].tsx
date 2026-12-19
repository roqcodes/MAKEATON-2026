import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Mic } from "lucide-react-native";
import {
  AppText,
  Button,
  Collapsible,
  IconButton,
  StatusBadge,
} from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { formatUnit } from "@/data/seed/catalog";
import { useCatalogItem } from "@/hooks/useCatalogItem";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useBookingDraftStore } from "@/stores/useBookingDraftStore";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const insets = useSafeAreaInsets();
  const startFromEquipment = useBookingDraftStore((s) => s.startFromEquipment);

  const { item, loading } = useCatalogItem(id);

  if (loading && !item) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!item) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>Equipment not found</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const book = () => {
    if (!item.available) return;
    startFromEquipment(item);
    router.push("/booking/request");
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("equipmentDetails")}</AppText>
        <IconButton
          icon={Mic}
          variant="ghost"
          accessibilityLabel="Ask AI"
          onPress={() => router.push("/assistant")}
        />
      </View>

      <AppScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
      >
        <View className="overflow-hidden rounded-lg border border-border">
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: "100%", height: 240 }}
            contentFit="cover"
          />
        </View>

        <AppText variant="title" className="mt-6">
          {item.name}
        </AppText>
        <AppText variant="body" muted className="mt-2">
          {item.summary}
        </AppText>

        {!item.available ? (
          <StatusBadge className="mt-3" label={copy("busy")} tone="warning" />
        ) : null}

        <View className="mt-5 flex-row items-center justify-between gap-3 rounded-lg border border-border bg-surface p-5">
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
          className="mt-6"
          disabled={!item.available}
          onPress={book}
        />
      </AppScrollView>
    </ScreenRoot>
  );
}