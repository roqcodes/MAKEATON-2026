import { View } from "react-native";
import { cn } from "@/lib/utils";

type LoadingSkeletonProps = {
  lines?: number;
  className?: string;
};

export function LoadingSkeleton({ lines = 3, className }: LoadingSkeletonProps) {
  return (
    <View className={cn("gap-3", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <View
          key={i}
          className="h-4 rounded-sm bg-border"
          style={{ width: `${100 - i * 12}%` }}
        />
      ))}
    </View>
  );
}