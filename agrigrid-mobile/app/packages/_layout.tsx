import { Stack } from "expo-router";
import { colors } from "@/constants/theme";

export default function PackagesStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: true, title: "Packages" }} />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}