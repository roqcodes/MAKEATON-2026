import { Tabs } from "expo-router";
import { MainTabBar } from "@/components/layout/MainTabBar";

export default function TabsLayout() {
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