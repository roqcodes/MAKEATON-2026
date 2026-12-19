import { Stack } from "expo-router";
import { colors } from "@/constants/theme";

export default function BookingStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="request" />
      <Stack.Screen name="confirm" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}