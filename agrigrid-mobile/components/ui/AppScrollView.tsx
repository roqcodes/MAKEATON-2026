import {
  Platform,
  ScrollView,
  type ScrollViewProps,
} from "react-native";
import { cn } from "@/lib/utils";

/**
 * ScrollView with native-like behavior: no persistent scrollbars / track indicators.
 */
export function AppScrollView({
  className,
  showsVerticalScrollIndicator,
  showsHorizontalScrollIndicator,
  ...props
}: ScrollViewProps) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={showsVerticalScrollIndicator ?? false}
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator ?? false}
      overScrollMode={Platform.OS === "android" ? "never" : undefined}
      className={cn(Platform.OS === "web" && "scrollbar-none", className)}
      {...props}
    />
  );
}