import { View } from "react-native";
import { AppText } from "./AppText";
import { cn } from "@/lib/utils";

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  className?: string;
};

export function ScreenHeader({
  title,
  subtitle,
  trailing,
  className,
}: ScreenHeaderProps) {
  return (
    <View
      className={cn(
        "mb-6 flex-row items-start justify-between gap-3 pt-1",
        className,
      )}
    >
      <View className="flex-1">
        <AppText variant="title">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" className="mt-1">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}