"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PhoneInputProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  hint?: string;
};

export function PhoneInput({ className, hint = "+91 10-digit mobile", ...props }: PhoneInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <Input
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder="9826012345"
        className={cn("tabular-nums", className)}
        {...props}
      />
      <span className="text-xs text-muted-foreground">{hint}</span>
    </div>
  );
}