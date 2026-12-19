import { View } from "react-native";
import { LoadingSkeleton } from "@/components/ui";

export function HomeSkeleton() {
  return (
    <View className="gap-4 pt-2">
      <View className="h-16 rounded-lg bg-border/70" />
      <View className="h-28 rounded-lg bg-border/60" />
      <LoadingSkeleton lines={4} />
      <View className="h-32 rounded-lg bg-border/50" />
    </View>
  );
}