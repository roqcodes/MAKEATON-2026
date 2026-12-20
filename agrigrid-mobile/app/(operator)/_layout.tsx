import { Redirect, Tabs } from "expo-router";
import { ClipboardList, User } from "lucide-react-native";
import { useAuthStore } from "@/stores/useAuthStore";
import { colors } from "@/constants/theme";

export default function OperatorLayout() {
  const role = useAuthStore((s) => s.role);
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href="/(auth)/phone" />;
  if (role !== "operator") return <Redirect href="/(tabs)" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: "NotoSans_600SemiBold",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "My Jobs",
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="job/[id]" options={{ href: null }} />
    </Tabs>
  );
}
