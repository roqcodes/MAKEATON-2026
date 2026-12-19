import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { LoadingSkeleton } from "./LoadingSkeleton";

type StateViewProps = {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: boolean;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyAction?: string;
  onEmptyAction?: () => void;
  children: React.ReactNode;
};

export function StateView({
  loading,
  error,
  onRetry,
  empty,
  emptyIcon,
  emptyTitle,
  emptyAction,
  onEmptyAction,
  children,
}: StateViewProps) {
  if (loading) {
    return (
      <View className="py-4">
        <LoadingSkeleton lines={5} />
      </View>
    );
  }
  if (error) {
    return (
      <View className="items-center px-4 py-12">
        <AppText variant="subtitle" className="text-center text-danger">
          {error}
        </AppText>
        {onRetry ? (
          <Button title="Retry" variant="secondary" size="md" className="mt-6" onPress={onRetry} />
        ) : null}
      </View>
    );
  }
  if (empty && emptyIcon && emptyTitle) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        actionLabel={emptyAction}
        onAction={onEmptyAction}
      />
    );
  }
  return <>{children}</>;
}