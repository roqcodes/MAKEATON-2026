import { StatusBadge } from "@/components/ui";
import type { StatusTone } from "@/components/ui/StatusBadge";
import type { PaymentStatus } from "@/lib/booking-types";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";

const paymentCopyKey: Record<PaymentStatus, CopyKey | null> = {
  none: null,
  awaiting_confirm: "paymentAwaitingConfirm",
  deposit_due: "paymentDepositDue",
  balance_due: "paymentBalanceDue",
  overdue: "paymentOverdue",
  paid: "paymentPaid",
};

const paymentTone: Record<PaymentStatus, StatusTone> = {
  none: "neutral",
  awaiting_confirm: "info",
  deposit_due: "warning",
  balance_due: "warning",
  overdue: "danger",
  paid: "success",
};

type PaymentStatusChipProps = {
  status: PaymentStatus;
  className?: string;
};

export function PaymentStatusChip({ status, className }: PaymentStatusChipProps) {
  const copy = useCopy();
  const key = paymentCopyKey[status];
  if (!key) return null;
  return (
    <StatusBadge
      className={className}
      label={copy(key)}
      tone={paymentTone[status]}
    />
  );
}