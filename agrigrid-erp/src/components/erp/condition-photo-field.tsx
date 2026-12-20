"use client";

import * as React from "react";
import Image from "next/image";
import { Camera, Expand, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  readClipboardImageAsDataUrl,
  readCompressedImageAsDataUrl,
} from "@/lib/media/read-image-data-url";
import { cn } from "@/lib/utils";

type ConditionPhotoFieldProps = {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
  hint?: string;
  className?: string;
};

/**
 * Mobile-friendly condition photo capture & upload field for tool rentals.
 * - "Take photo" opens the rear camera directly on mobile (`capture="environment"`).
 * - "Upload" opens gallery / file picker.
 * - Automatically compresses large camera captures for fast upload.
 */
export function ConditionPhotoField({
  value,
  onChange,
  label = "Condition photo (proof)",
  hint = "Take a clear photo with your camera or upload from gallery. Auto-compressed for fast upload.",
  className,
}: ConditionPhotoFieldProps) {
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const uploadInputRef = React.useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = React.useState(false);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      const compressed = await readCompressedImageAsDataUrl(file, {
        maxDimension: 1280,
        quality: 0.78,
      });
      onChange(compressed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process photo.");
    } finally {
      setProcessing(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    const hasImageItem = items && [...items].some((i) => i.type.startsWith("image/"));
    if (!hasImageItem) return;
    e.preventDefault();
    setProcessing(true);
    try {
      const dataUrl = await readClipboardImageAsDataUrl(items);
      if (dataUrl) onChange(dataUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not paste image.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>

      <div
        tabIndex={0}
        onPaste={handlePaste}
        className="flex flex-col gap-3 rounded-xl border border-dashed border-primary/30 bg-background/80 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {value ? (
          <div className="relative overflow-hidden rounded-xl border border-border/60 bg-muted">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block aspect-[16/10] w-full overflow-hidden"
              aria-label="View full photo"
            >
              <Image src={value} alt={label} fill className="object-cover" unoptimized />
              <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white">
                <Expand className="size-3" />
                View
              </span>
            </button>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
        )}

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="default"
            disabled={processing}
            className="h-10 w-full rounded-xl"
            onClick={() => cameraInputRef.current?.click()}
          >
            {processing ? (
              <Loader2 className="mr-1.5 size-4 animate-spin" />
            ) : (
              <Camera className="mr-1.5 size-4" />
            )}
            {value ? "Retake" : "Take photo"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={processing}
            className="h-10 w-full rounded-xl"
            onClick={() => uploadInputRef.current?.click()}
          >
            <ImagePlus className="mr-1.5 size-4" />
            Upload
          </Button>
        </div>

        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-fit text-xs text-muted-foreground hover:text-destructive"
            onClick={() => onChange(undefined)}
          >
            <X className="mr-1 size-3.5" />
            Remove photo
          </Button>
        ) : null}
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="p-3 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-sm">{label}</DialogTitle>
          </DialogHeader>
          {value ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
              <Image src={value} alt={label} fill className="object-contain" unoptimized />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
