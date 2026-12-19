import { View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { AppText } from "./AppText";
import { IconButton } from "./IconButton";
import { KpiStrip, type KpiItem } from "./KpiStrip";
import { cn } from "@/lib/utils";

type StackHeaderProps = {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  kpis?: KpiItem[];
  className?: string;
};

/** Balanced back + title bar for stack screens. */
export function StackHeader({ title, onBack, right, kpis, className }: StackHeaderProps) {
  const router = useRouter();
  const goBack = onBack ?? (() => router.back());

  return (
    <View className={cn("mb-4 pt-1", className)}>
      <View className="flex-row items-center gap-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Go back" onPress={goBack} />
        <View className="min-w-0 flex-1">
          <AppText variant="label" numberOfLines={1}>
            {title}
          </AppText>
        </View>
        {right ? <View className="shrink-0">{right}</View> : <View className="h-11 w-11" />}
      </View>
      {kpis?.length ? <KpiStrip items={kpis} className="mt-3" /> : null}
    </View>
  );
}