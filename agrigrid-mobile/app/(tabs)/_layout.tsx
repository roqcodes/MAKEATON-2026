import { Redirect, Tabs } from "expo-router";
import { MainTabBar } from "@/components/layout/MainTabBar";
import { useAuthStore } from "@/stores/useAuthStore";

export default function TabsLayout() {
  const role = useAuthStore((s) => s.role);
  if (role === "operator") return <Redirect href="/(operator)/index" />;

  return (
    <Tabs
      tabBar={(props) => <MainTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="equipment" options={{ title: "Equipment" }} />
      <Tabs.Screen name="farm" options={{ title: "My Farm" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings" }} />
    </Tabs>
  );
}