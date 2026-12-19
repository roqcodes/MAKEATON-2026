import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Leaf } from "lucide-react-native";
import { Button, AppText } from "@/components/ui";
import { LanguageCard } from "@/components/onboarding/LanguageCard";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { PRIMARY_LANGUAGE_CARDS } from "@/constants/languages";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCopy } from "@/hooks/useCopy";
import { shouldRequireAuth } from "@/constants/app-config";
import { colors } from "@/constants/theme";

export default function OnboardingLanguage() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const fromAuth = from === "auth";
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const markLanguageChosen = useAppStore((s) => s.markLanguageChosen);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const session = useAuthStore((s) => s.session);

  const continueNext = () => {
    markLanguageChosen();
    if (fromAuth) {
      router.back();
      return;
    }
    if (shouldRequireAuth && !session) {
      router.replace("/(auth)/phone");
      return;
    }
    if (!onboardingCompleted) {
      router.push("/(onboarding)/profile");
      return;
    }
    router.replace("/(tabs)");
  };

  return (
    <ScreenRoot>
      <View className="mx-auto w-full max-w-lg flex-1 px-5">
        <View className="flex-1 justify-center pb-4">
          <View className="mb-6 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Leaf size={26} color={colors.primary} />
          </View>
          <AppText variant="title">{copy("chooseLanguage")}</AppText>
          <AppText variant="body" muted className="mt-2">
            {copy("tagline")}
          </AppText>

          <View className="mt-8 gap-3">
            {PRIMARY_LANGUAGE_CARDS.map((item) => (
              <LanguageCard
                key={item.id}
                nativeName={item.nativeName}
                englishName={item.englishName}
                selected={language === item.code}
                onSelect={() => setLanguage(item.code)}
              />
            ))}
          </View>

          <AppText variant="caption" className="mt-6 text-center">
            {copy("moreLanguagesSoon")}
          </AppText>
        </View>

        <View
          className="border-t border-border bg-background pt-4"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Button title={copy("continue")} size="lg" onPress={continueNext} />
        </View>
      </View>
    </ScreenRoot>
  );
}