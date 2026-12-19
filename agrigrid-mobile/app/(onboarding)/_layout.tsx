import { Stack } from "expo-router";
import { colors } from "@/constants/theme";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Language" }} />
      <Stack.Screen name="profile" />
    </Stack>
  );
}