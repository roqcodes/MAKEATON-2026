import { Alert, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, IconButton, StatusBadge } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useFarmerInvoices } from "@/hooks/useFarmerInvoices";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useBookingsStore } from "@/stores/useBookingsStore";
import { cn } from "@/lib/utils";

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const copy = useCopy();
  const language = useAppStore((s) => s.language);
  const { getById, loading } = useFarmerInvoices();
  const invoice = id ? getById(id) : undefined;
  const hasBooking = useBookingsStore((s) =>
    invoice?.bookingId ? s.getBooking(invoice.bookingId) : undefined,
  );

  if (loading && !invoice) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!invoice) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Invoice not found</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const tone =
    invoice.status === "overdue"
      ? "danger"
      : invoice.status === "paid"
        ? "success"
        : "warning";

  const statusLabel = {
    draft: language === "hi" ? "ड्राफ्ट" : language === "ml" ? "ഡ്രാഫ്റ്റ്" : "Draft",
    sent: language === "hi" ? "देय" : language === "ml" ? "നൽകേണ്ടത്" : "Due",
    overdue: copy("paymentOverdue"),
    paid: copy("paymentPaid"),
  }[invoice.status];

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
        />
        <View className="flex-1">
          <AppText variant="label">{copy("invoiceDetail")}</AppText>
          <AppText variant="caption" muted>
            {invoice.number}
          </AppText>
        </View>
        <StatusBadge label={statusLabel} tone={tone} />
      </View>

      <AppScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View
          className={cn(
            "rounded-lg border bg-surface p-5",
            invoice.status === "overdue" ? "border-danger" : "border-border",
          )}
        >
          <AppText variant="title">{invoice.title}</AppText>
          <View className="mt-4 flex-row justify-between">
            <AppText muted>{copy("amountDue")}</AppText>
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{invoice.amountInr.toLocaleString("en-IN")}
            </AppText>
          </View>
          <View className="mt-2 flex-row justify-between">
            <AppText muted>{copy("dueDate")}</AppText>
            <AppText variant="label" className="tabular-nums">
              {invoice.dueDateLabel}
            </AppText>
          </View>
          <View className="mt-2 flex-row justify-between">
            <AppText muted>{copy("issuedOn")}</AppText>
            <AppText variant="label">{invoice.issuedLabel}</AppText>
          </View>
        </View>

        <View className="mt-6 gap-2 rounded-lg border border-border bg-surface p-4">
          {invoice.lineItems.map((line) => (
            <View key={line.label} className="flex-row justify-between gap-3">
              <AppText variant="caption" className="flex-1">
                {line.label}
              </AppText>
              <AppText variant="caption" className="tabular-nums">
                ₹{line.amountInr.toLocaleString("en-IN")}
              </AppText>
            </View>
          ))}
        </View>

        <AppText variant="caption" className="mt-4" muted>
          {invoice.pdfPlaceholderNote}
        </AppText>

        <Button
          title={copy("viewPdfPlaceholder")}
          variant="secondary"
          className="mt-4"
          onPress={() =>
            Alert.alert(copy("viewPdfPlaceholder"), invoice.pdfPlaceholderNote)
          }
        />

        <View className="mt-6 rounded-lg bg-background p-4">
          <AppText variant="body" muted>
            {copy("payAtYard")}
          </AppText>
        </View>

        {invoice.bookingId && hasBooking ? (
          <Button
            title={copy("yourBooking")}
            variant="ghost"
            className="mt-4"
            onPress={() => router.push(`/booking/${invoice.bookingId}`)}
          />
        ) : null}
      </AppScrollView>
    </ScreenRoot>
  );
}