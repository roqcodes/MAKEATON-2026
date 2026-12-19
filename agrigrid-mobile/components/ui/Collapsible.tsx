import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import { AppText } from "./AppText";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type CollapsibleProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

export function Collapsible({ title, children, className }: CollapsibleProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className={cn("rounded-lg bg-background p-4", className)}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        className="flex-row items-center justify-between"
      >
        <AppText variant="label" className="flex-1 pr-2">
          {title}
        </AppText>
        <ChevronDown
          size={20}
          color={colors.muted}
          style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
        />
      </Pressable>
      {open ? <View className="mt-3 border-t border-border pt-3">{children}</View> : null}
    </View>
  );
}