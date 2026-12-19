import { Children, isValidElement, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Enter } from "@/components/ui/Enter";
import { colors } from "@/constants/theme";
import { cn } from "@/lib/utils";

type ScreenRootProps = {
  children: ReactNode;
  className?: string;
  style?: ViewStyle;
  /** Status-bar / notch fill — match your screen header (default app canvas). */
  topInsetColor?: string;
  staggerContent?: boolean;
};

function staggerChildren(children: ReactNode, enabled: boolean) {
  if (!enabled) return children;
  return <Enter className="flex-1">{children}</Enter>;
}

/** Top safe area + flex column shell. Children should live in a single `flex-1` tree. */
export function ScreenRoot({
  children,
  className,
  style,
  topInsetColor = colors.background,
  staggerContent = false,
}: ScreenRootProps) {
  const normalized = Children.toArray(children).filter(
    (child) => child != null && typeof child !== "boolean",
  );

  const body =
    normalized.length === 1 && isValidElement(normalized[0]) ? (
      normalized[0]
    ) : (
      <View className="flex-1">{normalized}</View>
    );

  const content = staggerChildren(body, staggerContent);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className={cn("flex-1", className)}
      style={[{ backgroundColor: topInsetColor }, style]}
    >
      <View className="flex-1" style={{ backgroundColor: topInsetColor }}>
        {content}
      </View>
    </SafeAreaView>
  );
}