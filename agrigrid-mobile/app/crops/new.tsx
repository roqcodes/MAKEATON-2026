import { useState } from "react";
import { View, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, Input } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useFarmStore } from "@/stores/useFarmStore";
import { soybeanKharifStages } from "@/data/seed/lifecycle";
import { cn } from "@/lib/utils";

export default function NewCropSeasonScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const fields = useFarmStore((s) => s.fields);
  const addSeason = useFarmStore((s) => s.addSeason);

  const [fieldId, setFieldId] = useState(fields[0]?.id ?? "");
  const [title, setTitle] = useState("Kharif plan");
  const [crop, setCrop] = useState("Soybean");
  const [season, setSeason] = useState("Kharif 2026");

  const save = () => {
    if (!fieldId || !title.trim()) return;
    addSeason({
      fieldId,
      title: title.trim(),
      crop: crop.trim(),
      season: season.trim(),
      stages: soybeanKharifStages,
    });
    router.back();
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{copy("newSeason")}</AppText>
      </View>
      <AppScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
        <AppText variant="label" className="mb-2">
          {copy("linkedField")}
        </AppText>
        <View className="mb-4 flex-row flex-wrap gap-2">
          {fields.map((f) => {
            const selected = fieldId === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFieldId(f.id)}
                className={cn(
                  "rounded-full border px-4 py-2",
                  selected ? "border-primary bg-primary/10" : "border-border bg-surface",
                )}
              >
                <AppText variant="label" className={selected ? "text-primary" : undefined}>
                  {f.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <Input label={copy("seasonTitle")} value={title} onChangeText={setTitle} />
        <Input className="mt-4" label={copy("cropName")} value={crop} onChangeText={setCrop} />
        <Input className="mt-4" label="Season" value={season} onChangeText={setSeason} />
        <Button title={copy("saveSeason")} className="mt-6" onPress={save} />
      </AppScrollView>
    </ScreenRoot>
  );
}