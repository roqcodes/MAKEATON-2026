import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Screen, Input, Button, AppText } from "@/components/ui";
import { useAppStore } from "@/stores/useAppStore";
import { useCopy } from "@/hooks/useCopy";

function normalizePhone(value: string) {
  return value.replace(/\D/g, "").slice(-10);
}

export default function OnboardingProfile() {
  const router = useRouter();
  const copy = useCopy();
  const setProfile = useAppStore((s) => s.setProfile);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const existing = useAppStore((s) => s.profile);

  const [name, setName] = useState(existing?.name ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [village, setVillage] = useState(existing?.village ?? "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; village?: string }>({});

  const submit = () => {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = copy("nameError");
    const digits = normalizePhone(phone);
    if (digits.length !== 10) nextErrors.phone = copy("phoneError");
    if (!village.trim()) nextErrors.village = copy("villageError");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setProfile({ name: name.trim(), phone: digits, village: village.trim() });
    completeOnboarding();
    router.replace("/(tabs)");
  };

  return (
    <Screen scroll>
      <AppText variant="label" className="text-primary">
        {copy("onboardingStep2")}
      </AppText>
      <AppText variant="title" className="mt-2">
        {copy("profileTitle")}
      </AppText>
      <AppText variant="body" muted className="mt-2">
        {copy("profileSubtitle")}
      </AppText>

      <View className="mt-8 gap-5">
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
          label={copy("villageLabel")}
          value={village}
          onChangeText={setVillage}
          placeholder="Village name"
          error={errors.village}
        />
      </View>

      <Button title={copy("finish")} size="lg" className="mt-8" onPress={submit} />
    </Screen>
  );
}
