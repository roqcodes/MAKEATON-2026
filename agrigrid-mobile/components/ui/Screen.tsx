import { type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { cn } from "@/lib/utils";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  className?: string;
  contentClassName?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  topInsetColor?: string;
  staggerContent?: boolean;
};

function useTabBarPadding() {
  try {
    return useBottomTabBarHeight();
  } catch {
    return 0;
  }
}

export function Screen({
  children,
  scroll,
  padded = true,
  className,
  contentClassName,
  refreshing,
  onRefresh,
  topInsetColor,
  staggerContent = false,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const tabBarHeight = useTabBarPadding();

  const scrollBottomPadding =
    tabBarHeight + insets.bottom + (keyboardInset > 0 ? keyboardInset : 16);

  const body = scroll ? (
    <AppScrollView
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} />
        ) : undefined
      }
      contentContainerStyle={{
        paddingBottom: scrollBottomPadding,
        flexGrow: 1,
      }}
      className={cn("flex-1", contentClassName)}
    >
      {children}
    </AppScrollView>
  ) : (
    <View className={cn("flex-1", contentClassName)}>{children}</View>
  );

  const paddedBody = (
    <View className={cn("mx-auto w-full max-w-lg flex-1", padded && "px-5")}>{body}</View>
  );

  return (
    <ScreenRoot
      className={cn("bg-background", className)}
      topInsetColor={topInsetColor}
      staggerContent={staggerContent}
    >
      {scroll ? (
        paddedBody
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        >
          {paddedBody}
        </KeyboardAvoidingView>
      )}
    </ScreenRoot>
  );
}