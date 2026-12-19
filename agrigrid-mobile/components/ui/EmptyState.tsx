import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { colors } from "@/constants/theme";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Center within scroll area / full tab body. */
  fill?: boolean;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  fill = false,
  className,
}: EmptyStateProps) {
  return (
    <View
      className={cn(
        "items-center px-4 py-12",
        fill && "min-h-[280px] flex-1 justify-center",
        className,
      )}
    >
      <View className={cn("items-center", fill && "w-full")}>
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Icon size={28} color={colors.primary} />
        </View>
        <AppText variant="subtitle" className="text-center">
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" className="mt-2 max-w-[300px] text-center text-muted">
            {description}
          </AppText>
        ) : null}
        {actionLabel && onAction ? (
          <Button title={actionLabel} size="lg" className="mt-6 max-w-[280px]" onPress={onAction} />
        ) : null}
      </View>
    </View>
  );
}