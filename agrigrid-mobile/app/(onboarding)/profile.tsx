import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { UserRound } from "lucide-react-native";
import { Input, Button, AppText, Banner } from "@/components/ui";
import { KeyboardFormLayout } from "@/components/layout/KeyboardFormLayout";
import {
  IndiaStateCityFields,
  type IndiaLocationValue,
} from "@/components/forms/IndiaStateCityFields";
import { saveFarmerProfileToErp } from "@/lib/api/farmer-profile";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";

function normalizePhone(value: string) {
  return value.replace(/\D/g, "").slice(-10);
}

export default function OnboardingProfile() {
  const router = useRouter();
  const copy = useCopy();
  const setProfile = useAppStore((s) => s.setProfile);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const refreshProfileLink = useAuthStore((s) => s.refreshProfileLink);
  const existing = useAppStore((s) => s.profile);

  const [name, setName] = useState(existing?.name ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [addressLine, setAddressLine] = useState(existing?.address?.line1 ?? "");
  const [location, setLocation] = useState<IndiaLocationValue>({
    stateIso: existing?.address?.stateIso ?? "",
    stateName: existing?.address?.stateName ?? "",
    cityName: existing?.address?.cityName ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
    state?: string;
    city?: string;
  }>({});

  const submit = async () => {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = copy("nameError");
    const digits = normalizePhone(phone);
    if (digits.length !== 10) nextErrors.phone = copy("phoneError");
    if (!addressLine.trim()) nextErrors.address = copy("addressError");
    if (!location.stateIso) nextErrors.state = copy("stateError");
    if (!location.cityName.trim()) nextErrors.city = copy("cityError");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const profile = {
      name: name.trim(),
      phone: digits,
      address: {
        line1: addressLine.trim(),
        stateIso: location.stateIso,
        stateName: location.stateName,
        cityName: location.cityName.trim(),
      },
    };

    setSaving(true);
    setSaveError(null);
    const saved = await saveFarmerProfileToErp(profile);
    setSaving(false);
    if (!saved.customerId) {
      setSaveError(saved.error ?? "Could not save your profile");
      return;
    }

    setProfile(profile);
    completeOnboarding();
    await refreshProfileLink();
    router.replace("/(tabs)");
  };

  return (
    <KeyboardFormLayout
      footer={<Button title={copy("finish")} size="lg" loading={saving} onPress={submit} />}
    >
      <View className="mb-6 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
        <UserRound size={26} color={colors.primary} />
      </View>
      <AppText variant="title">{copy("profileTitle")}</AppText>
      <AppText variant="body" muted className="mt-2">
        {copy("profileSubtitle")}
      </AppText>

      <View className="mt-8 gap-4">
        <Input
          label={copy("nameLabel")}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          placeholder="Rajesh Patidar"
          error={errors.name}
        />
        <Input
          label={copy("phoneLabel")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={14}
          placeholder="10-digit mobile"
          error={errors.phone}
        />
        <Input
          label={copy("addressLabel")}
          value={addressLine}
          onChangeText={setAddressLine}
          placeholder={copy("addressPlaceholder")}
          multiline
          textAlignVertical="top"
          inputClassName="min-h-[88px] py-3"
          error={errors.address}
        />
        <IndiaStateCityFields
          value={location}
          onChange={setLocation}
          errors={{ state: errors.state, city: errors.city }}
        />
        {saveError ? <Banner title="Could not save" message={saveError} /> : null}
      </View>
    </KeyboardFormLayout>
  );
}