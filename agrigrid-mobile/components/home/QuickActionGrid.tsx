import { View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Cog, Leaf, Mic, Package } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";
import { colors } from "@/constants/theme";

type Action = {
  key: string;
  labelKey: CopyKey;
  icon: LucideIcon;
  href: string;
  primary?: boolean;
};

export function QuickActionGrid() {
  const router = useRouter();
  const copy = useCopy();

  const actions: Action[] = [
    { key: "book", labelKey: "bookEquipment", icon: Cog, href: "/(tabs)/equipment" },
    { key: "farm", labelKey: "myFarm", icon: Leaf, href: "/(tabs)/farm" },
    { key: "assistant", labelKey: "assistant", icon: Mic, href: "/assistant", primary: true },
    { key: "packages", labelKey: "packages", icon: Package, href: "/packages" },
  ];

  return (
    <View className="flex-row flex-wrap gap-3">
      {actions.map((action) => (
        <Pressable
          key={action.key}
          onPress={() => router.push(action.href as never)}
          className="min-h-[104px] w-[47%] rounded-lg border border-border bg-surface p-4 active:opacity-95"
          style={
            action.primary
              ? { backgroundColor: colors.primary, borderColor: colors.primary }
              : undefined
          }
        >
          <action.icon
            size={24}
            color={action.primary ? colors.primaryForeground : colors.primary}
          />
          <AppText
            variant="label"
            className={`mt-3 ${action.primary ? "text-primary-foreground" : "text-foreground"}`}
          >
            {copy(action.labelKey)}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}