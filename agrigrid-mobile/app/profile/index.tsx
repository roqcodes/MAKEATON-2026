import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, FileText, Languages, LogOut, Mail, MapPin } from "lucide-react-native";
import { Screen, ScreenHeader, AppText, Card } from "@/components/ui";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { shouldRequireAuth } from "@/constants/app-config";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";
import { languageNativeName, nextFunctionalLanguage } from "@/constants/languages";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "");
  return letters.join("") || "A";
}

export default function ProfileScreen() {
  const router = useRouter();
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const signOut = useAuthStore((s) => s.signOut);
  const customerId = useAuthStore((s) => s.customerId);
  const userEmail = useAuthStore((s) => s.user?.email);
  const name = profile?.name ?? "Farmer";

  const signOutAndLeave = () => {
    void signOut().then(() => router.replace("/(auth)/phone"));
  };

  return (
    <Screen scroll>
      <ScreenHeader title={copy("accountTitle")} subtitle={copy("accountSubtitle")} />

      <Card className="mb-5">
        <View className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-primary">
            <AppText variant="subtitle" className="text-primary-foreground">
              {initials(name)}
            </AppText>
          </View>
          <View className="flex-1">
            <AppText variant="subtitle">{name}</AppText>
            <AppText variant="caption" className="mt-1">
              {customerId ? "Linked to yard records" : "Sign in to sync your farm"}
            </AppText>
          </View>
        </View>
      </Card>

      <Card className="mb-5 p-0">
        <View className="flex-row items-center gap-3 border-b border-border px-4 py-4">
          <Mail size={20} color={colors.muted} />
          <View className="flex-1">
            <AppText variant="caption">{copy("authEmailLabel")}</AppText>
            <AppText variant="label" className="mt-0.5">
              {userEmail || profile?.phone || "—"}
            </AppText>
          </View>
        </View>
        <View className="flex-row items-center gap-3 px-4 py-4">
          <MapPin size={20} color={colors.muted} />
          <View className="flex-1">
            <AppText variant="caption">{copy("accountVillage")}</AppText>
            <AppText variant="label" className="mt-0.5">
              {profile?.village || "—"}
            </AppText>
          </View>
        </View>
      </Card>

      <AppText variant="label" className="mb-3">
        {copy("accountTitle")}
      </AppText>

      <Card className="mb-5 p-0">
        <Pressable
          accessibilityRole="button"
          onPress={() => setLanguage(nextFunctionalLanguage(language))}
          className="flex-row items-center gap-3 border-b border-border px-4 py-4 active:bg-background"
        >
          <Languages size={20} color={colors.foreground} />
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
          onPress={() => router.push("/invoices")}
          className="flex-row items-center gap-3 px-4 py-4 active:bg-background"
        >
          <FileText size={20} color={colors.foreground} />
          <AppText variant="label" className="flex-1">
            {copy("accountInvoices")}
          </AppText>
          <ChevronRight size={18} color={colors.muted} />
        </Pressable>
      </Card>

      {shouldRequireAuth ? (
        <Pressable
          accessibilityRole="button"
          onPress={signOutAndLeave}
          className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface active:bg-background"
        >
          <LogOut size={18} color={colors.danger} />
          <AppText variant="label" className="text-danger">
            {copy("authSignOut")}
          </AppText>
        </Pressable>
      ) : null}
    </Screen>
  );
}
