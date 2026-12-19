"use client";

import * as React from "react";
import Image from "next/image";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { readClipboardImageAsDataUrl, readImageFileAsDataUrl } from "@/lib/media/read-image-data-url";
import { cn } from "@/lib/utils";

type ImagePasteFieldProps = {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
  hint?: string;
  className?: string;
};

export function ImagePasteField({
  value,
  onChange,
  label = "Photo",
  hint = "Upload or paste (Ctrl+V). Max 900 KB.",
  className,
}: ImagePasteFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await readImageFileAsDataUrl(file));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load image.");
    }
  };

  const onPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    const hasImageItem = items && [...items].some((i) => i.type.startsWith("image/"));
    if (!hasImageItem) return;
    e.preventDefault();
    try {
      const dataUrl = await readClipboardImageAsDataUrl(items);
      if (dataUrl) onChange(dataUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not paste image.");
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div
        tabIndex={0}
        onPaste={onPaste}
        className={cn(
          "flex flex-col gap-3 rounded-xl border border-dashed border-primary/25 bg-background/80 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center",
        )}
      >
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted">
          {value ? (
            <Image src={value} alt="" fill className="object-cover" unoptimized />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImagePlus className="size-6 opacity-60" aria-hidden />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs text-muted-foreground">{hint}</p>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                void pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <ImagePlus className="mr-1.5 size-3.5" />
              Upload
            </Button>
            {value ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
                <X className="mr-1.5 size-3.5" />
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}