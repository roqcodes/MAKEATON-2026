import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Sprout } from "lucide-react-native";
import { Input, Button, AppText, Banner, ChoiceChip } from "@/components/ui";
import { KeyboardFormLayout } from "@/components/layout/KeyboardFormLayout";
import { useCopy } from "@/hooks/useCopy";
import { useFields } from "@/hooks/useFields";
import { createCropSeasonInErp } from "@/lib/api/seasons-live";
import { colors } from "@/constants/theme";

const seasonKinds = ["Kharif", "Rabi", "Zaid"];
const crops = ["Soybean", "Wheat", "Cotton", "Maize"];

export default function NewCropSeasonScreen() {
  const router = useRouter();
  const copy = useCopy();
  const { fields } = useFields();
  const [fieldId, setFieldId] = useState(fields[0]?.id ?? "");
  const [seasonKind, setSeasonKind] = useState("Kharif");
  const [crop, setCrop] = useState("Soybean");
  const [title, setTitle] = useState(`${seasonKind} plan`);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!fieldId) {
      setError("Select a field first");
      return;
    }
    setSaving(true);
    setError(null);
    const year = new Date().getFullYear();
    const result = await createCropSeasonInErp({
      fieldId,
      title: title.trim() || `${crop} ${seasonKind}`,
      crop,
      seasonLabel: `${seasonKind} ${year}`,
    });
    setSaving(false);
    if (!result.seasonId) {
      setError(result.error ?? "Could not create season");
      return;
    }
    router.replace(`/crops/${result.seasonId}`);
  };

  return (
    <KeyboardFormLayout
      footer={<Button title={copy("saveSeason")} size="lg" loading={saving} onPress={save} />}
    >
      <View className="mb-4 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
        <Sprout size={26} color={colors.primary} />
      </View>
      <AppText variant="title">{copy("newSeason")}</AppText>
      <AppText variant="body" muted className="mb-4 mt-1">
        Link a field and crop cycle.
      </AppText>

      <AppText variant="label" className="mb-2">
        {copy("linkedField")}
      </AppText>
      <View className="mb-4 flex-row flex-wrap gap-2">
        {fields.map((f) => (
          <ChoiceChip
            key={f.id}
            label={f.label}
            selected={fieldId === f.id}
            onPress={() => setFieldId(f.id)}
          />
        ))}
      </View>

      <AppText variant="label" className="mb-2">
        Season
      </AppText>
      <View className="mb-4 flex-row flex-wrap gap-2">
        {seasonKinds.map((k) => (
          <ChoiceChip
            key={k}
            label={k}
            selected={seasonKind === k}
            onPress={() => {
              setSeasonKind(k);
              setTitle(`${k} plan`);
            }}
          />
        ))}
      </View>

      <AppText variant="label" className="mb-2">
        {copy("cropName")}
      </AppText>
      <View className="mb-4 flex-row flex-wrap gap-2">
        {crops.map((c) => (
          <ChoiceChip key={c} label={c} selected={crop === c} onPress={() => setCrop(c)} />
        ))}
      </View>

      <Input label={copy("seasonTitle")} value={title} onChangeText={setTitle} />
      {error ? <Banner title="Could not save" message={error} className="mt-4" /> : null}
    </KeyboardFormLayout>
  );
}