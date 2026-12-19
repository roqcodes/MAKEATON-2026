import { Pressable, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Home, Cog, Leaf, CalendarDays, Mic } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { colors } from "@/constants/theme";
import * as Haptics from "expo-haptics";

const FAB_SIZE = 56;
const FAB_LIFT = 22;

const tabs = [
  { name: "index", label: "Home", Icon: Home },
  { name: "equipment", label: "Equipment", Icon: Cog },
  { name: "farm", label: "My Farm", Icon: Leaf },
  { name: "bookings", label: "Bookings", Icon: CalendarDays },
] as const;

export function MainTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const openAssistant = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/assistant");
  };

  const renderTab = (tab: (typeof tabs)[number]) => {
    const route = state.routes.find((r) => r.name === tab.name);
    const focused = state.routes[state.index]?.name === tab.name;
    const color = focused ? colors.primary : colors.muted;

    return (
      <Pressable
        key={tab.name}
        accessibilityRole="button"
        accessibilityState={{ selected: focused }}
        onPress={() => route && navigateToTab(route.key)}
        className="min-h-[52px] flex-1 items-center justify-end pb-1 pt-2"
      >
        <tab.Icon size={22} color={color} />
        <AppText variant="caption" className={focused ? "text-primary" : "text-muted"}>
          {tab.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View
      className="border-t border-border bg-surface"
      style={{
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: FAB_LIFT,
      }}
    >
      <View className="flex-row items-end px-1">
        {tabs.slice(0, 2).map(renderTab)}

        <View
          className="items-center justify-end pb-1"
          style={{ width: 80, marginTop: -FAB_LIFT }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ask assistant"
            onPress={openAssistant}
            className="items-center justify-center rounded-full bg-primary active:opacity-90"
            style={{ width: FAB_SIZE, height: FAB_SIZE }}
          >
            <Mic size={24} color={colors.primaryForeground} />
          </Pressable>
          <AppText variant="caption" className="mt-1 text-muted">
            AI
          </AppText>
        </View>

        {tabs.slice(2).map(renderTab)}
      </View>
    </View>
  );
}