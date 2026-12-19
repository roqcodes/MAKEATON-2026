"use client";

import { MessageSquareText } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BookingConfirmationEntry } from "@/lib/domain/orchestration";

type HindiConfirmationPreviewProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confirmation: BookingConfirmationEntry | null;
};

export function HindiConfirmationPreview({
  open,
  onOpenChange,
  confirmation,
}: HindiConfirmationPreviewProps) {
  if (!confirmation) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareText className="size-4 text-primary" />
            Hindi Confirmation ({confirmation.bookingNo})
          </DialogTitle>
          <DialogDescription>
            Logged in `booking_confirmations` ({confirmation.channel.replace("_", " ")}) on{" "}
            {new Date(confirmation.sentAt).toLocaleString("en-IN")}.
          </DialogDescription>
        </DialogHeader>
        <div className="whitespace-pre-line rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
          {confirmation.messageText}
        </div>
      </DialogContent>
    </Dialog>
  );
}
