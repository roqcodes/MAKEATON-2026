import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { ScreenRoot } from "@/components/layout/ScreenRoot";

type KeyboardAvoidingScreenProps = {
  children: ReactNode;
  className?: string;
  topInsetColor?: string;
};

export function KeyboardAvoidingScreen({
  children,
  className,
  topInsetColor,
}: KeyboardAvoidingScreenProps) {
  return (
    <ScreenRoot className={className} topInsetColor={topInsetColor}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
        keyboardVerticalOffset={0}
      >
        {children}
      </KeyboardAvoidingView>
    </ScreenRoot>
  );
}