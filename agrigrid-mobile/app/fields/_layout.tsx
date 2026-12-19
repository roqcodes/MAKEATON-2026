import { Stack } from "expo-router";
import { colors } from "@/constants/theme";

export default function FieldsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: true, title: "Fields" }} />
      <Stack.Screen name="new" />
      <Stack.Screen name="[id]/index" options={{ title: "" }} />
      <Stack.Screen name="[id]/edit" options={{ title: "" }} />
    </Stack>
  );
}