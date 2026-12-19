"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bighaToAcres } from "@/lib/validation/common";
import { cn } from "@/lib/utils";

type BighaAcreFieldProps = {
  factor: number;
  factorLabel?: string;
  defaultBigha?: number;
  onBighaChange: (bigha: number | null, acres: number | null) => void;
  disabled?: boolean;
};

export function BighaAcreField({
  factor,
  factorLabel,
  defaultBigha,
  onBighaChange,
  disabled,
}: BighaAcreFieldProps) {
  const [bighaText, setBighaText] = useState(defaultBigha != null ? String(defaultBigha) : "");

  useEffect(() => {
    if (defaultBigha != null) setBighaText(String(defaultBigha));
  }, [defaultBigha]);

  const bigha = bighaText ? Number(bighaText) : NaN;
  const acres = Number.isFinite(bigha) && bigha > 0 ? bighaToAcres(bigha, factor) : null;

  function handleChange(value: string) {
    setBighaText(value);
    const next = value ? Number(value) : NaN;
    const nextAcres =
      Number.isFinite(next) && next > 0 ? bighaToAcres(next, factor) : null;
    onBighaChange(
      Number.isFinite(next) && next > 0 ? next : null,
      nextAcres,
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="field-bigha">Area (bigha)</Label>
        <Input
          id="field-bigha"
          inputMode="decimal"
          value={bighaText}
          disabled={disabled}
          className="tabular-nums"
          onChange={(e) => handleChange(e.target.value)}
        />
        <span className="text-xs text-muted-foreground">
          Factor {factor} ac/bigha{factorLabel ? ` · ${factorLabel}` : ""}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Canonical acres (dispatch)</Label>
        <div
          className={cn(
            "flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm font-medium tabular-nums",
          )}
        >
          {acres != null ? acres.toFixed(4) : "—"}
        </div>
      </div>
    </div>
  );
}