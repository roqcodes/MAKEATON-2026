import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";
import { cn } from "@/lib/utils";

type ScreenRootProps = {
  children: ReactNode;
  className?: string;
  style?: ViewStyle;
  /** Status-bar / notch fill — match your screen header (default app canvas). */
  topInsetColor?: string;
};

/**
 * Paints the top safe-area inset with the same color as the header row below it.
 */
export function ScreenRoot({
  children,
  className,
  style,
  topInsetColor = colors.background,
}: ScreenRootProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className={cn("flex-1", className)} style={[{ backgroundColor: topInsetColor }, style]}>
      <View style={{ height: insets.top, backgroundColor: topInsetColor }} />
      <View className="flex-1" style={{ backgroundColor: topInsetColor }}>
        {children}
      </View>
    </View>
  );
}