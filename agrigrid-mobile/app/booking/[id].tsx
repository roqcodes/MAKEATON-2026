import { useState } from "react";
import { Alert, Linking, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Headphones } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AppText,
  Button,
  Collapsible,
  IconButton,
  StatusBadge,
} from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { BookingTimeline } from "@/components/bookings/BookingTimeline";
import { PaymentStatusChip } from "@/components/bookings/PaymentStatusChip";
import { useBookingDetail } from "@/hooks/useBookingDetail";
import { cancelBooking, cancelToolRental } from "@/lib/api/bookings-live";
import { findInvoiceForBooking } from "@/lib/api/invoices-live";
import { useFarmerInvoices } from "@/hooks/useFarmerInvoices";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";
import type { FarmerBooking } from "@/lib/booking-types";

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

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const { booking, loading, error, reload } = useBookingDetail(id);
  const [cancelling, setCancelling] = useState(false);
  const { invoices } = useFarmerInvoices();
  const invoice = booking
    ? booking.invoiceId
      ? invoices.find((i) => i.id === booking.invoiceId)
      : findInvoiceForBooking(invoices, booking.id)
    : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!booking) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText>{error ?? "Booking not found"}</AppText>
        <Button title="Retry" className="mt-4" onPress={() => void reload()} />
        <Button title="Back" variant="ghost" className="mt-2" onPress={() => router.back()} />
      </View>
    );
  }

  const cancelRequest = () => {
    if (booking.status !== "pending") return;
    const isToolRental = booking.bookingRef?.startsWith("TR-") ?? false;
    Alert.alert(
      isToolRental ? "Cancel tool rental?" : "Cancel booking?",
      "The yard will be notified.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: isToolRental ? "Cancel rental" : "Cancel booking",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setCancelling(true);
              const res = isToolRental
                ? await cancelToolRental(booking.id)
                : await cancelBooking(booking.id);
              setCancelling(false);
              if (res.error) {
                Alert.alert("Could not cancel", res.error);
                return;
              }
              await reload();
            })();
          },
        },
      ],
    );
  };

  const driverLine = [booking.fieldLabel, booking.driverName ? `Driver: ${booking.driverName}` : null]
    .filter(Boolean)
    .join(" · ");

  const callDriver = () => {
    const phone = booking.driverPhone?.replace(/\s/g, "") ?? "tel:";
    if (phone === "tel:") {
      Alert.alert(copy("callDriver"), "Driver phone will appear after yard confirmation.");
      return;
    }
    void Linking.openURL(`tel:${phone}`);
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("yourBooking")}</AppText>
        <IconButton
          icon={Headphones}
          variant="default"
          accessibilityLabel={copy("contactSupport")}
          onPress={() =>
            Alert.alert(copy("contactSupport"), "Support chat connects in Phase 08 ERP integration.")
          }
        />
      </View>

      <AppScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
          gap: 24,
        }}
      >
        <View className="gap-3 rounded-2xl border-2 border-border bg-surface p-5">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            {booking.liveStatusLabel ? (
              <StatusBadge label={booking.liveStatusLabel} tone="success" />
            ) : (
              <StatusBadge
                label={copy(statusCopyKey[booking.status])}
                tone={statusTone[booking.status]}
              />
            )}
            <AppText variant="body" className="tabular-nums text-muted">
              {booking.scheduleShort ?? booking.dateLabel}
            </AppText>
          </View>
          <AppText variant="title">{booking.title}</AppText>
          {driverLine ? (
            <AppText variant="body" muted>
              {driverLine}
            </AppText>
          ) : null}
          <View className="flex-row items-center justify-between border-t border-border pt-3">
            <AppText variant="body" muted>
              {copy("estimatedCharge")}
            </AppText>
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{booking.totalInr.toLocaleString("en-IN")}
            </AppText>
          </View>
          <PaymentStatusChip status={booking.paymentStatus} />
        </View>

        <View className="gap-4 rounded-2xl border-2 border-border bg-surface p-5">
          <AppText variant="subtitle">{copy("bookingStatus")}</AppText>
          <BookingTimeline steps={booking.timeline} />
        </View>

        <Collapsible title={copy("bookingIdLog")}>
          <AppText variant="caption" className="text-muted">
            · Booking ID: #{booking.bookingRef}
          </AppText>
          {booking.logLines?.map((line) => (
            <AppText key={line} variant="caption" className="mt-1 text-muted">
              · {line}
            </AppText>
          ))}
        </Collapsible>

        {invoice ? (
          <View className="rounded-lg border border-border bg-surface p-4">
            <AppText variant="label">{copy("linkedInvoice")}</AppText>
            <AppText variant="caption" className="mt-1 text-muted">
              {invoice.number} · ₹{invoice.amountInr.toLocaleString("en-IN")} · {invoice.dueDateLabel}
            </AppText>
            <Button
              title={copy("invoiceDetail")}
              variant="secondary"
              className="mt-3"
              onPress={() => router.push(`/invoices/${invoice.id}`)}
            />
          </View>
        ) : null}

        <View className="rounded-lg bg-background p-4">
          <AppText variant="caption" muted>
            {copy("payAtYard")}
          </AppText>
        </View>

        {booking.status === "pending" ? (
          <Button
            title="Cancel request"
            variant="outline"
            size="lg"
            loading={cancelling}
            onPress={cancelRequest}
          />
        ) : null}
        {booking.driverName ? (
          <Button
            title={`${copy("callDriver")} (${booking.driverName.split(" ")[0]})`}
            size="lg"
            onPress={callDriver}
          />
        ) : null}
      </AppScrollView>
    </ScreenRoot>
  );
}