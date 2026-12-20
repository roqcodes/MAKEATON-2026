import { View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { AppText, Card, StatusBadge } from "@/components/ui";
import type { FarmerBooking } from "@/lib/booking-types";
import { PaymentStatusChip } from "./PaymentStatusChip";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";
import { colors } from "@/constants/theme";

const statusCopyKey: Record<FarmerBooking["status"], CopyKey> = {
  pending: "statusPending",
  confirmed: "statusConfirmed",
  in_progress: "statusInProgress",
  completed: "statusCompleted",
  cancelled: "statusCancelled",
};

const statusTone = {
  pending: "warning",
  confirmed: "success",
  in_progress: "info",
  completed: "neutral",
  cancelled: "danger",
} as const;

type BookingListCardProps = {
  booking: FarmerBooking;
  onPress: () => void;
};

export function BookingListCard({ booking, onPress }: BookingListCardProps) {
  const copy = useCopy();

  return (
    <Card className="mb-3.5 border-2 border-border p-5" onPress={onPress}>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <AppText variant="subtitle">{booking.title}</AppText>
          <AppText variant="caption" className="mt-1">
            {booking.dateLabel}
          </AppText>
          {booking.fieldLabel ? (
            <AppText variant="caption" className="mt-1 text-muted">
              {booking.fieldLabel}
            </AppText>
          ) : null}
          {booking.totalInr > 0 ? (
            <AppText variant="caption" className="mt-1 tabular-nums font-sans-medium text-foreground">
              ₹{booking.totalInr.toLocaleString("en-IN")}
            </AppText>
          ) : null}
          <View className="mt-3 flex-row flex-wrap items-center gap-2">
            <StatusBadge
              label={copy(statusCopyKey[booking.status])}
              tone={statusTone[booking.status]}
            />
            <PaymentStatusChip status={booking.paymentStatus} />
          </View>
        </View>
        <ChevronRight size={20} color={colors.muted} />
      </View>
    </Card>
  );
}
