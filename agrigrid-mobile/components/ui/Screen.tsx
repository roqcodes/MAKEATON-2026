import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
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
};

export function Screen({
  children,
  scroll,
  padded = true,
  className,
  contentClassName,
  refreshing,
  onRefresh,
  topInsetColor,
}: ScreenProps) {
  const insets = useSafeAreaInsets();

  const body = scroll ? (
    <AppScrollView
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} />
        ) : undefined
      }
      contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      className={cn("flex-1", contentClassName)}
    >
      {children}
    </AppScrollView>
  ) : (
    <View className={cn("flex-1", contentClassName)}>{children}</View>
  );

  return (
    <ScreenRoot className={cn("bg-background", className)} topInsetColor={topInsetColor}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className={cn("mx-auto w-full max-w-lg flex-1", padded && "px-5")}>{body}</View>
      </KeyboardAvoidingView>
    </ScreenRoot>
  );
}