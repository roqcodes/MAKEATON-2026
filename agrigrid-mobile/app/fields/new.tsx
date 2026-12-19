import { useMemo, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { AppText, Button, ChoiceChip, IconButton, Input, Banner } from "@/components/ui";
import { KeyboardFormLayout } from "@/components/layout/KeyboardFormLayout";
import {
  IndiaStateCityFields,
  type IndiaLocationValue,
} from "@/components/forms/IndiaStateCityFields";
import { useCopy } from "@/hooks/useCopy";
import { useFields } from "@/hooks/useFields";
import { createFieldInErp } from "@/lib/api/fields-live";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAppStore } from "@/stores/useAppStore";
import { fieldFromAcreInput, fieldFromBighaInput } from "@/lib/farm-utils";
import { acresFromBigha, bighaFromAcres, DEFAULT_BIGHA_FACTOR } from "@/lib/field-units";

const cropOptions = ["Soybean", "Wheat", "Cotton", "Maize", "Paddy", "Mustard"];

export default function NewFieldScreen() {
  const router = useRouter();
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const customerId = useAuthStore((s) => s.customerId);
  const { reload } = useFields();

  const [label, setLabel] = useState("");
  const [cropName, setCropName] = useState("Soybean");
  const [customCrop, setCustomCrop] = useState("");
  const [unit, setUnit] = useState<"bigha" | "acre">("bigha");
  const [areaInput, setAreaInput] = useState("");
  const [locality, setLocality] = useState(profile?.address?.line1 ?? "");
  const [soilNote, setSoilNote] = useState("");
  const [accessNote, setAccessNote] = useState("");
  const [location, setLocation] = useState<IndiaLocationValue>({
    stateIso: profile?.address?.stateIso ?? "",
    stateName: profile?.address?.stateName ?? "",
    cityName: profile?.address?.cityName ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedCrop = customCrop.trim() || cropName;

  const preview = useMemo(() => {
    const v = parseFloat(areaInput);
    if (!Number.isFinite(v) || v <= 0) return null;
    if (unit === "bigha") {
      const acres = acresFromBigha(v);
      return { bigha: v, acres };
    }
    const bigha = bighaFromAcres(v);
    return { bigha, acres: v };
  }, [areaInput, unit]);

  const save = async () => {
    const v = parseFloat(areaInput);
    if (!label.trim() || !resolvedCrop.trim() || !Number.isFinite(v) || v <= 0) {
      setError(copy("invalidBigha"));
      return;
    }
    setError(null);
    setSaving(true);
    if (!customerId) {
      await useAuthStore.getState().refreshProfileLink();
    }
    const linkedId = useAuthStore.getState().customerId;
    if (!linkedId) {
      setSaving(false);
      setError(useAuthStore.getState().authError ?? "Sign in before adding a field");
      return;
    }
    const payload =
      unit === "bigha"
        ? fieldFromBighaInput(label.trim(), resolvedCrop.trim(), v, {
            village: locality.trim() || undefined,
            soilNote: soilNote.trim() || undefined,
            accessNote: accessNote.trim() || undefined,
          })
        : fieldFromAcreInput(label.trim(), resolvedCrop.trim(), v, DEFAULT_BIGHA_FACTOR, {
            village: locality.trim() || undefined,
            soilNote: soilNote.trim() || undefined,
            accessNote: accessNote.trim() || undefined,
          });

    const saved = await createFieldInErp({
      customerId: linkedId,
      label: payload.label,
      cropName: payload.cropName,
      areaAcres: payload.areaAcres,
      enteredBigha: payload.enteredBigha,
      bighaFactor: payload.bighaFactor,
      village: payload.village,
      soilNote: payload.soilNote,
      accessNote: payload.accessNote,
    });
    setSaving(false);
    if (!saved.id) {
      setError(saved.error ?? "Could not save field");
      return;
    }
    await reload();
    router.replace(`/fields/${saved.id}`);
  };

  return (
    <KeyboardFormLayout
      footer={<Button title={copy("saveField")} size="lg" loading={saving} onPress={save} />}
    >
      <View className="mb-4 flex-row items-center gap-3">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{copy("newField")}</AppText>
      </View>

      <Input label={copy("fieldName")} value={label} onChangeText={setLabel} />
      <AppText variant="caption" className="mb-2 mt-4">
        {copy("cropName")}
      </AppText>
      <View className="mb-2 flex-row flex-wrap gap-2">
        {cropOptions.map((c) => (
          <ChoiceChip
            key={c}
            label={c}
            selected={cropName === c && !customCrop}
            onPress={() => {
              setCropName(c);
              setCustomCrop("");
            }}
          />
        ))}
      </View>
      <Input placeholder="Other crop" value={customCrop} onChangeText={setCustomCrop} />

      <View className="mt-4 flex-row gap-2">
        {(["bigha", "acre"] as const).map((u) => (
          <ChoiceChip
            key={u}
            label={u === "bigha" ? copy("bighaLabel") : "Acres"}
            selected={unit === u}
            shape="rounded"
            className="flex-1"
            onPress={() => setUnit(u)}
          />
        ))}
      </View>
      <Input
        className="mt-3"
        label={unit === "bigha" ? copy("bighaLabel") : "Area (acres)"}
        value={areaInput}
        onChangeText={setAreaInput}
        keyboardType="decimal-pad"
      />
      {preview ? (
        <AppText variant="caption" className="mt-2 tabular-nums text-muted">
          {copy("acresComputed")}: {preview.acres.toFixed(2)} ac · {preview.bigha.toFixed(2)} bigha
        </AppText>
      ) : null}

      <Input className="mt-4" label="Locality / village" value={locality} onChangeText={setLocality} />
      <View className="mt-4">
        <IndiaStateCityFields value={location} onChange={setLocation} />
      </View>
      <Input className="mt-4" label="Soil type (optional)" value={soilNote} onChangeText={setSoilNote} />
      <Input className="mt-4" label="Gate / access note (optional)" value={accessNote} onChangeText={setAccessNote} />
      {error ? <Banner title="Could not save" message={error} className="mt-4" /> : null}
    </KeyboardFormLayout>
  );
}