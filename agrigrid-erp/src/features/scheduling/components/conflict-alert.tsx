import { AlertTriangle, X } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ConflictAlert({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="relative pr-10">
      <AlertTriangle className="size-4" />
      <AlertTitle className="text-sm font-semibold">Scheduling conflict detected</AlertTitle>
      <AlertDescription className="text-xs">{message}</AlertDescription>
      {onDismiss ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDismiss}
          className="absolute right-2 top-2 h-6 w-6 text-destructive hover:bg-destructive/10"
        >
          <X className="size-3.5" />
          <span className="sr-only">Dismiss</span>
        </Button>
      ) : null}
    </Alert>
  );
}
