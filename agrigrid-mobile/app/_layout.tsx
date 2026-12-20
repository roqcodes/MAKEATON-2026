import "../global.css";
import "react-native-gesture-handler";
import "react-native-reanimated";

import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import * as SystemUI from "expo-system-ui";
import { NavigationBar } from "expo-navigation-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useFonts } from "expo-font";
import {
  NotoSans_400Regular,
  NotoSans_600SemiBold,
  NotoSans_700Bold,
} from "@expo-google-fonts/noto-sans";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { AppText } from "@/components/ui";
import { colors } from "@/constants/theme";
import { bindSupabaseAppStateAuthRefresh } from "@/lib/supabase";
import { useAuthStore } from "@/stores/useAuthStore";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    NotoSans_400Regular,
    NotoSans_600SemiBold,
    NotoSans_700Bold,
  });

  useEffect(() => {
    // Fonts load hook — splash can be added in a later polish phase.
  }, [fontsLoaded]);

  useEffect(() => {
    const unsubscribeAuth = useAuthStore.getState().initAuth();
    const unsubscribeRefresh = bindSupabaseAppStateAuthRefresh();
    return () => {
      unsubscribeAuth();
      unsubscribeRefresh();
    };
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    if (Platform.OS === "android") {
      NavigationBar.setStyle("dark");
    }
  }, []);

  if (!fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText variant="body" muted>
          Loading AgriGrid…
        </AppText>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <StatusBar style="dark" />
          {Platform.OS === "android" ? (
            <NavigationBar style="dark" />
          ) : null}
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="(operator)" />
            <Stack.Screen
              name="assistant"
              options={{ presentation: "fullScreenModal", animation: "fade" }}
            />
            <Stack.Screen name="equipment" />
            <Stack.Screen name="booking" />
            <Stack.Screen name="invoices" />
            <Stack.Screen name="fields" />
            <Stack.Screen name="packages" />
            <Stack.Screen name="profile" />
          </Stack>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}