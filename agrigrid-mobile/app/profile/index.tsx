import { useState } from "react";
import { Alert, Modal, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  Languages,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Sprout,
  UserRound,
} from "lucide-react-native";
import { Screen, ScreenHeader, AppText, Input, Button, Banner, StatusBadge } from "@/components/ui";
import {
  IndiaStateCityFields,
  type IndiaLocationValue,
} from "@/components/forms/IndiaStateCityFields";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { shouldRequireAuth } from "@/constants/app-config";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";
import { languageNativeName, PRIMARY_LANGUAGE_CARDS } from "@/constants/languages";
import { formatProfileAddress } from "@/lib/profile-location";
import { saveFarmerProfileToErp } from "@/lib/api/farmer-profile";
import type { AppLanguage } from "@/constants/i18n";
import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "");
  return letters.join("") || "A";
}

function normalizePhone(value: string) {
  return value.replace(/\D/g, "").slice(-10);
}

export default function ProfileScreen() {
  const router = useRouter();
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const signOut = useAuthStore((s) => s.signOut);
  const customerId = useAuthStore((s) => s.customerId);
  const userEmail = useAuthStore((s) => s.user?.email);
  const name = profile?.name ?? "Farmer";
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.name ?? "");
  const [phoneInput, setPhoneInput] = useState(profile?.phone ?? "");
  const [addressLine, setAddressLine] = useState(profile?.address?.line1 ?? "");
  const [location, setLocation] = useState<IndiaLocationValue>({
    stateIso: profile?.address?.stateIso ?? "",
    stateName: profile?.address?.stateName ?? "",
    cityName: profile?.address?.cityName ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const persistProfile = async (patch: {
    name: string;
    phone: string;
    address: NonNullable<typeof profile>["address"];
  }) => {
    setSaving(true);
    setSaveError(null);
    const saved = await saveFarmerProfileToErp(patch);
    setSaving(false);
    if (!saved.customerId) {
      setSaveError(saved.error ?? "Could not save profile");
      return false;
    }
    setProfile(patch);
    return true;
  };

  const savePersonal = async () => {
    const digits = normalizePhone(phoneInput);
    if (!nameInput.trim() || digits.length !== 10) {
      setSaveError(copy("phoneError"));
      return;
    }
    const address = profile?.address ?? {
      line1: addressLine.trim() || "—",
      stateIso: location.stateIso,
      stateName: location.stateName,
      cityName: location.cityName.trim() || "—",
    };
    const ok = await persistProfile({
      name: nameInput.trim(),
      phone: digits,
      address,
    });
    if (ok) setEditingPersonal(false);
  };

  const saveAddress = async () => {
    if (!addressLine.trim() || !location.stateIso || !location.cityName.trim()) {
      setSaveError(copy("addressError"));
      return;
    }
    const ok = await persistProfile({
      name: profile?.name ?? nameInput.trim(),
      phone: profile?.phone ?? normalizePhone(phoneInput),
      address: {
        line1: addressLine.trim(),
        stateIso: location.stateIso,
        stateName: location.stateName,
        cityName: location.cityName.trim(),
      },
    });
    if (ok) setEditingAddress(false);
  };

  const pickLanguage = (code: AppLanguage) => {
    setLanguage(code);
    setLangOpen(false);
  };

  const signOutAndLeave = () => {
    Alert.alert(copy("authSignOut"), "You will need to sign in again to book machinery.", [
      { text: "Cancel", style: "cancel" },
      {
        text: copy("authSignOut"),
        style: "destructive",
        onPress: () => void signOut().then(() => router.replace("/(auth)/phone")),
      },
    ]);
  };

  return (
    <Screen scroll>
      <ScreenHeader icon={UserRound} title={copy("accountTitle")} />

      <View className="mb-5 flex-row items-center gap-4 rounded-2xl border-2 border-border bg-surface p-5">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <AppText variant="title" className="text-primary">
            {initials(name)}
          </AppText>
        </View>
        <View className="flex-1">
          <AppText variant="subtitle">{name}</AppText>
          <StatusBadge
            label={customerId ? "Linked to yard" : "Not linked"}
            tone={customerId ? "success" : "warning"}
            className="mt-2 self-start"
          />
        </View>
      </View>

      {saveError ? <Banner title="Could not save" message={saveError} className="mb-4" /> : null}

      <AppText variant="label" className="mb-2">
        Personal details
      </AppText>
      <View className="mb-6 overflow-hidden rounded-2xl border-2 border-border bg-surface p-5">
        {editingPersonal ? (
          <>
            <Input label={copy("nameLabel")} value={nameInput} onChangeText={setNameInput} />
            <Input className="mt-3" label={copy("phoneLabel")} value={phoneInput} onChangeText={setPhoneInput} keyboardType="phone-pad" />
            <View className="mt-4 flex-row gap-2">
              <Button title="Cancel" variant="secondary" className="flex-1" onPress={() => setEditingPersonal(false)} />
              <Button title={copy("saveField")} className="flex-1" loading={saving} onPress={savePersonal} />
            </View>
          </>
        ) : (
          <>
            <View className="flex-row items-center gap-3.5 border-b border-border pb-4">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Mail size={18} color={colors.primary} />
              </View>
              <View className="flex-1">
                <AppText variant="caption">{copy("authEmailLabel")}</AppText>
                <AppText variant="label" className="mt-0.5">
                  {userEmail || "—"}
                </AppText>
              </View>
            </View>
            <View className="flex-row items-center gap-3.5 py-4">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Phone size={18} color={colors.primary} />
              </View>
              <View className="flex-1">
                <AppText variant="caption">{copy("phoneLabel")}</AppText>
                <AppText variant="label" className="mt-0.5">
                  {profile?.phone ? `+91 ${profile.phone}` : "—"}
                </AppText>
              </View>
            </View>
            <Button title="Edit name & phone" variant="secondary" onPress={() => setEditingPersonal(true)} />
          </>
        )}
      </View>

      <AppText variant="label" className="mb-2">
        {copy("accountAddress")}
      </AppText>
      <View className="mb-6 overflow-hidden rounded-2xl border-2 border-border bg-surface p-5">
        {editingAddress ? (
          <>
            <Input label={copy("accountAddress")} value={addressLine} onChangeText={setAddressLine} />
            <View className="mt-3">
              <IndiaStateCityFields value={location} onChange={setLocation} />
            </View>
            <View className="mt-4 flex-row gap-2">
              <Button title="Cancel" variant="secondary" className="flex-1" onPress={() => setEditingAddress(false)} />
              <Button title={copy("saveField")} className="flex-1" loading={saving} onPress={saveAddress} />
            </View>
          </>
        ) : (
          <>
            <View className="flex-row items-start gap-3.5">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <MapPin size={18} color={colors.primary} />
              </View>
              <AppText variant="label" className="mt-1 flex-1">
                {formatProfileAddress(profile) || "Add your delivery address"}
              </AppText>
            </View>
            <Button title="Edit address" variant="secondary" className="mt-4" onPress={() => setEditingAddress(true)} />
          </>
        )}
      </View>

      <AppText variant="label" className="mb-3 font-sans-medium text-base">
        Preferences & links
      </AppText>

      <View className="mb-6 overflow-hidden rounded-2xl border-2 border-border bg-surface">
        <Pressable
          accessibilityRole="button"
          onPress={() => setLangOpen(true)}
          className="flex-row items-center gap-3.5 border-b border-border px-5 py-4 active:bg-background"
        >
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Languages size={18} color={colors.primary} />
          </View>
          <View className="flex-1">
            <AppText variant="label">{copy("accountLanguage")}</AppText>
            <AppText variant="caption" className="mt-0.5">
              {languageNativeName(language)}
            </AppText>
          </View>
          <ChevronRight size={18} color={colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(tabs)/farm")}
          className="flex-row items-center gap-3.5 border-b border-border px-5 py-4 active:bg-background"
        >
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Sprout size={18} color={colors.primary} />
          </View>
          <AppText variant="label" className="flex-1">
            {copy("myFarm")}
          </AppText>
          <ChevronRight size={18} color={colors.muted} />
        </Pressable>
      </View>

      {shouldRequireAuth ? (
        <Button title={copy("authSignOut")} variant="danger" size="lg" onPress={signOutAndLeave} />
      ) : null}

      <Modal visible={langOpen} animationType="slide" transparent onRequestClose={() => setLangOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setLangOpen(false)}>
          <Pressable className="rounded-t-3xl bg-surface p-5 pb-10" onPress={(e) => e.stopPropagation()}>
            <AppText variant="title" className="mb-4">
              {copy("accountLanguage")}
            </AppText>
            {PRIMARY_LANGUAGE_CARDS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => item.code && pickLanguage(item.code)}
                className={cn(
                  "mb-2 flex-row items-center justify-between rounded-2xl border px-4 py-3",
                  item.code === language ? "border-primary bg-primary/10" : "border-border",
                )}
              >
                <AppText variant="label">{item.nativeName}</AppText>
                <AppText variant="caption" muted>
                  {item.englishName}
                </AppText>
              </Pressable>
            ))}
            <Button title="Close" variant="secondary" className="mt-2" onPress={() => setLangOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}