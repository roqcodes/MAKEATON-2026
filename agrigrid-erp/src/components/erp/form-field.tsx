import type { LucideIcon } from "lucide-react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Shared control styling for filters and forms */
export const erpControlClass =
  "h-10 w-full rounded-xl border-border/80 bg-canvas text-sm shadow-none";

export const erpControlSmClass = "h-9 w-full rounded-xl border-border/80 bg-canvas text-sm";

type FormFieldProps = {
  label: string;
  htmlFor?: string;
  icon?: LucideIcon;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
};

export function FormField({
  label,
  htmlFor,
  icon: Icon,
  hint,
  required,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label
        htmlFor={htmlFor}
        className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {Icon ? <Icon className="size-3.5 shrink-0 opacity-80" aria-hidden /> : null}
        <span>
          {label}
          {required ? (
            <span className="ml-0.5 text-destructive" aria-hidden>
              *
            </span>
          ) : null}
        </span>
      </Label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

type FormSectionProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
};

export function FormSection({ title, description, icon: Icon, children, className }: FormSectionProps) {
  return (
    <section
      className={cn(
        "space-y-4 rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5",
        className,
      )}
    >
      <div className="flex gap-3">
        {Icon ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
          {description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}