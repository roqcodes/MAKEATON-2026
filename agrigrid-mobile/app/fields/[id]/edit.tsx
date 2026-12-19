import { useMemo, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { AppText, Button, IconButton, Input, Banner } from "@/components/ui";
import { KeyboardFormLayout } from "@/components/layout/KeyboardFormLayout";
import { useCopy } from "@/hooks/useCopy";
import { useFields } from "@/hooks/useFields";
import { deleteFieldInErp, updateFieldInErp } from "@/lib/api/fields-live";
import { acresFromBigha } from "@/lib/field-units";
import { cn } from "@/lib/utils";

const cropOptions = ["Soybean", "Wheat", "Cotton", "Maize", "Paddy", "Mustard"];

export default function EditFieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const copy = useCopy();
  const { fields, reload } = useFields();
  const field = fields.find((f) => f.id === id);

  const [label, setLabel] = useState(field?.label ?? "");
  const [cropName, setCropName] = useState(field?.cropName ?? "");
  const [bigha, setBigha] = useState(field ? String(field.enteredBigha) : "");
  const [locality, setLocality] = useState(field?.village ?? "");
  const [soilNote, setSoilNote] = useState(field?.soilNote ?? "");
  const [accessNote, setAccessNote] = useState(field?.accessNote ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acres = useMemo(() => {
    const v = parseFloat(bigha);
    if (!Number.isFinite(v) || v <= 0) return null;
    return acresFromBigha(v);
  }, [bigha]);

  if (!field && fields.length > 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Field not found</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  if (!field) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  const save = async () => {
    const b = parseFloat(bigha);
    if (!label.trim() || !cropName.trim() || !Number.isFinite(b) || b <= 0 || !acres) {
      setError(copy("invalidBigha"));
      return;
    }
    setSaving(true);
    setError(null);
    const result = await updateFieldInErp(field.id, {
      label: label.trim(),
      cropName: cropName.trim(),
      enteredBigha: b,
      areaAcres: acres,
      bighaFactor: field.bighaFactor,
      soilNote: soilNote.trim() || undefined,
      accessNote: accessNote.trim() || undefined,
    });
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    await reload();
    router.back();
  };

  const confirmDelete = () => {
    Alert.alert("Delete field?", "This cannot be undone. Active bookings block deletion.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void (async () => {
            setSaving(true);
            const result = await deleteFieldInErp(field.id);
            setSaving(false);
            if (result.error) {
              setError(result.error);
              return;
            }
            await reload();
            router.replace("/(tabs)/farm");
          })();
        },
      },
    ]);
  };

  return (
    <KeyboardFormLayout
      footer={
        <View className="gap-2 border-t border-border bg-background px-5 py-3">
          <Button title={copy("saveField")} size="lg" loading={saving} onPress={save} />
          <Button title="Delete field" variant="secondary" loading={saving} onPress={confirmDelete} />
        </View>
      }
    >
      <View className="mb-4 flex-row items-center gap-3">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{copy("edit")}</AppText>
      </View>

      <Input label={copy("fieldName")} value={label} onChangeText={setLabel} />
      <AppText variant="caption" className="mb-2 mt-4">
        {copy("cropName")}
      </AppText>
      <View className="mb-2 flex-row flex-wrap gap-2">
        {cropOptions.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCropName(c)}
            className={cn(
              "rounded-full border px-3 py-2",
              cropName === c ? "border-primary bg-primary/10" : "border-border bg-surface",
            )}
          >
            <AppText variant="caption">{c}</AppText>
          </Pressable>
        ))}
      </View>
      <Input className="mt-2" label={copy("cropName")} value={cropName} onChangeText={setCropName} />
      <Input className="mt-4" label={copy("bighaLabel")} value={bigha} onChangeText={setBigha} keyboardType="decimal-pad" />
      {acres != null ? (
        <AppText variant="caption" className="mt-2 tabular-nums">
          {copy("acresComputed")}: {acres.toFixed(2)} ac (saved {field.areaAcres} ac)
        </AppText>
      ) : null}
      <Input className="mt-4" label="Locality / village" value={locality} onChangeText={setLocality} />
      <Input className="mt-4" label="Soil type (optional)" value={soilNote} onChangeText={setSoilNote} />
      <Input className="mt-4" label="Gate / access note (optional)" value={accessNote} onChangeText={setAccessNote} />
      {error ? <Banner title="Could not save" message={error} className="mt-4" /> : null}
    </KeyboardFormLayout>
  );
}