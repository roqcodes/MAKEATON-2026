import { useEffect } from "react";
import { Redirect } from "expo-router";
import { View } from "react-native";
import { AppText } from "@/components/ui";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { shouldRequireAuth } from "@/constants/app-config";

export default function EntryRedirect() {
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const languageChosen = useAppStore((s) => s.languageChosen);
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const authReady = useAuthStore((s) => s.authReady);
  const session = useAuthStore((s) => s.session);
  const role = useAuthStore((s) => s.role);

  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => {
      useAppStore.setState({ _hasHydrated: true });
    });
    if (useAppStore.persist.hasHydrated()) {
      useAppStore.setState({ _hasHydrated: true });
    }
    return unsub;
  }, []);

  if (!hasHydrated || (shouldRequireAuth && !authReady)) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>AgriGrid</AppText>
      </View>
    );
  }

  if (!languageChosen) {
    return <Redirect href="/(onboarding)" />;
  }

  if (shouldRequireAuth && !session) {
    return <Redirect href="/(auth)/phone" />;
  }

  if (role === "operator") {
    return <Redirect href="/(operator)/index" />;
  }

  if (!onboardingCompleted) {
    return <Redirect href="/(onboarding)/profile" />;
  }

  return <Redirect href="/(tabs)" />;
}