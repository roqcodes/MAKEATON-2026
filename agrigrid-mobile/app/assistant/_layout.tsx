import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { NavigationBar } from "expo-navigation-bar";
import { assistantColors } from "@/constants/assistant-theme";
import { colors } from "@/constants/theme";

export default function AssistantLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(assistantColors.surface);
    if (Platform.OS === "android") {
      NavigationBar.setStyle("light");
    }
    return () => {
      void SystemUI.setBackgroundColorAsync(colors.background);
      if (Platform.OS === "android") {
        NavigationBar.setStyle("dark");
      }
    };
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: assistantColors.surface },
          animation: "fade",
        }}
      />
    </>
  );
}