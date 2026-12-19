import { Text, type TextProps } from "react-native";
import { cn } from "@/lib/utils";

type Variant = "display" | "title" | "subtitle" | "body" | "caption" | "label";

const variantClass: Record<Variant, string> = {
  display: "text-[32px] leading-[40px] font-sans-bold text-foreground",
  title: "text-2xl leading-8 font-sans-bold text-foreground",
  subtitle: "text-xl leading-7 font-sans-medium text-foreground",
  body: "text-base leading-6 font-sans text-foreground",
  caption: "text-sm leading-5 font-sans text-muted",
  label: "text-sm leading-5 font-sans-medium text-foreground",
};

type AppTextProps = TextProps & {
  variant?: Variant;
  muted?: boolean;
  className?: string;
};

export function AppText({
  variant = "body",
  muted,
  className,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      className={cn(
        variantClass[variant],
        muted && "text-muted",
        className,
      )}
    />
  );
}