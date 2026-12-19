import { useMemo, useState } from "react";
import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, Input } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useFarmStore } from "@/stores/useFarmStore";
import { acresFromBigha } from "@/lib/field-units";

export default function EditFieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const fields = useFarmStore((s) => s.fields);
  const updateField = useFarmStore((s) => s.updateField);

  const field = fields.find((f) => f.id === id);

  const [label, setLabel] = useState(field?.label ?? "");
  const [cropName, setCropName] = useState(field?.cropName ?? "");
  const [bigha, setBigha] = useState(field ? String(field.enteredBigha) : "");
  const [village, setVillage] = useState(field?.village ?? "");

  const acres = useMemo(() => {
    const v = parseFloat(bigha);
    if (!Number.isFinite(v) || v <= 0) return null;
    return acresFromBigha(v);
  }, [bigha]);

  if (!field) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Field not found</AppText>
      </View>
    );
  }

  const save = () => {
    const b = parseFloat(bigha);
    if (!label.trim() || !Number.isFinite(b) || b <= 0) return;
    updateField(field.id, {
      label: label.trim(),
      cropName: cropName.trim(),
      enteredBigha: b,
      areaAcres: acresFromBigha(b),
      village: village.trim() || undefined,
    });
    router.back();
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{copy("edit")}</AppText>
      </View>
      <AppScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
        <Input label={copy("fieldName")} value={label} onChangeText={setLabel} />
        <Input className="mt-4" label={copy("cropName")} value={cropName} onChangeText={setCropName} />
        <Input className="mt-4" label={copy("bighaLabel")} value={bigha} onChangeText={setBigha} keyboardType="decimal-pad" />
        {acres != null ? (
          <AppText variant="caption" className="mt-2 tabular-nums">
            {copy("acresComputed")}: {acres} (was {field.areaAcres})
          </AppText>
        ) : null}
        <Input className="mt-4" label={copy("villageLabel")} value={village} onChangeText={setVillage} />
        <Button title={copy("saveField")} className="mt-6" onPress={save} />
      </AppScrollView>
    </ScreenRoot>
  );
}