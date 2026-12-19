import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "./AppText";
import { KpiStrip, type KpiItem } from "./KpiStrip";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type ScreenHeaderProps = {
  title: string;
  icon?: LucideIcon;
  step?: string;
  trailing?: React.ReactNode;
  kpis?: KpiItem[];
  className?: string;
};

export function ScreenHeader({
  title,
  icon: Icon,
  step,
  trailing,
  kpis,
  className,
}: ScreenHeaderProps) {
  return (
    <View className={cn("mb-4 pt-1", className)}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          {Icon ? (
            <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Icon size={22} color={colors.primary} />
            </View>
          ) : null}
          <View className="min-w-0 flex-1 justify-center">
            {step ? (
              <AppText variant="label" className="mb-0.5 text-primary">
                {step}
              </AppText>
            ) : null}
            <AppText variant="title" numberOfLines={1}>
              {title}
            </AppText>
          </View>
        </View>
        {trailing ? <View className="shrink-0">{trailing}</View> : null}
      </View>
      {kpis?.length ? <KpiStrip items={kpis} className="mt-3" /> : null}
    </View>
  );
}