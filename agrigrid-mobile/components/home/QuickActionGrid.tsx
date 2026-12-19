import { View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Cog, FileText, Leaf, Package } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";
import { colors } from "@/constants/theme";
import { cn } from "@/lib/utils";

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
    { key: "invoices", labelKey: "invoicesTitle", icon: FileText, href: "/invoices", primary: true },
    { key: "packages", labelKey: "packages", icon: Package, href: "/packages" },
  ];

  return (
    <View className="flex-row flex-wrap gap-3">
      {actions.map((action) => (
        <Pressable
          key={action.key}
          onPress={() => router.push(action.href as never)}
          accessibilityRole="button"
          className={cn(
            "min-h-[116px] w-[48%] justify-between rounded-2xl border-2 p-4 active:opacity-95",
            action.primary
              ? "border-primary bg-primary"
              : "border-border bg-surface active:border-primary/40 active:bg-primary/5",
          )}
        >
          <View
            className={cn(
              "h-11 w-11 items-center justify-center rounded-xl",
              action.primary ? "bg-white/20" : "bg-primary/10",
            )}
          >
            <action.icon
              size={22}
              color={action.primary ? colors.primaryForeground : colors.primary}
            />
          </View>
          <AppText
            variant="label"
            className={cn(
              "mt-2 font-sans-medium text-base",
              action.primary ? "text-primary-foreground" : "text-foreground",
            )}
          >
            {copy(action.labelKey)}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}