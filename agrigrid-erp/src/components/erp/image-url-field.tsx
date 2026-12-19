"use client";

import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ImageUrlFieldProps = {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  hint?: string;
  placeholder?: string;
  className?: string;
};

function previewSrc(url: string): string | null {
  const t = url.trim();
  if (!/^https?:\/\//i.test(t)) return null;
  return t;
}

export function ImageUrlField({
  value,
  onChange,
  label = "Photo URL",
  hint = "Paste a direct image link (https://…jpg or …png). Unsplash / Imgur / your CDN work.",
  placeholder = "https://images.unsplash.com/photo-…",
  className,
}: ImageUrlFieldProps) {
  const src = previewSrc(value);

  return (
    <div className={cn("grid gap-2", className)}>
      <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted">
          {src ? (
            <Image src={src} alt="" fill className="object-cover" unoptimized />
          ) : (
            <div className="flex size-full items-center justify-center px-2 text-center text-[10px] text-muted-foreground">
              Preview
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Input
            type="url"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="rounded-xl"
          />
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      </div>
    </div>
  );
}