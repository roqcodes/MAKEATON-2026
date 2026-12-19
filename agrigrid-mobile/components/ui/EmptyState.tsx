import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { colors } from "@/constants/theme";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="items-center py-12">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-border/60">
        <Icon size={28} color={colors.primary} />
      </View>
      <AppText variant="subtitle" className="text-center">
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" className="mt-2 max-w-[280px] text-center">
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} className="mt-6" onPress={onAction} />
      ) : null}
    </View>
  );
}