import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { cn } from "@/lib/utils";

type KeyboardFormLayoutProps = {
  children: ReactNode;
  footer: ReactNode;
  topInsetColor?: string;
  className?: string;
};

/** Fixed footer + scrollable fields; keeps inputs above the keyboard. */
export function KeyboardFormLayout({
  children,
  footer,
  topInsetColor,
  className,
}: KeyboardFormLayoutProps) {
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();

  return (
    <ScreenRoot topInsetColor={topInsetColor} className={className}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
        keyboardVerticalOffset={0}
      >
        <View className={cn("mx-auto w-full max-w-lg flex-1 px-5")}>
          <AppScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingTop: 8,
              paddingBottom: keyboardInset > 0 ? 24 : 16,
            }}
          >
            {children}
          </AppScrollView>

          <View
            className="border-t border-border bg-background pt-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 16),
            }}
          >
            {footer}
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenRoot>
  );
}