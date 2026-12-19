import { useMemo, useState } from "react";
import { View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, Input } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useFarmStore, fieldFromBighaInput } from "@/stores/useFarmStore";
import { acresFromBigha } from "@/lib/field-units";

export default function NewFieldScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const addField = useFarmStore((s) => s.addField);

  const [label, setLabel] = useState("");
  const [cropName, setCropName] = useState("Soybean");
  const [bigha, setBigha] = useState("");
  const [village, setVillage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const acres = useMemo(() => {
    const v = parseFloat(bigha);
    if (!Number.isFinite(v) || v <= 0) return null;
    return acresFromBigha(v);
  }, [bigha]);

  const save = () => {
    const b = parseFloat(bigha);
    if (!label.trim() || !cropName.trim() || !Number.isFinite(b) || b <= 0) {
      setError(copy("invalidBigha"));
      return;
    }
    setError(null);
    const payload = fieldFromBighaInput(label.trim(), cropName.trim(), b, {
      village: village.trim() || undefined,
    });
    addField(payload);
    router.back();
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("newField")}</AppText>
      </View>
      <AppScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <Input label={copy("fieldName")} value={label} onChangeText={setLabel} />
        <Input className="mt-4" label={copy("cropName")} value={cropName} onChangeText={setCropName} />
        <Input
          className="mt-4"
          label={copy("bighaLabel")}
          value={bigha}
          onChangeText={setBigha}
          keyboardType="decimal-pad"
          error={error ?? undefined}
        />
        {acres != null ? (
          <AppText variant="caption" className="mt-2 tabular-nums">
            {copy("acresComputed")}: {acres}
          </AppText>
        ) : null}
        <Input
          className="mt-4"
          label={copy("villageLabel")}
          value={village}
          onChangeText={setVillage}
        />
        <AppText variant="caption" muted className="mt-4">
          {copy("mapsNote")}
        </AppText>
        <Button title={copy("saveField")} className="mt-6" onPress={save} />
      </AppScrollView>
    </ScreenRoot>
  );
}