import { useCallback, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { FileText } from "lucide-react-native";
import { AppText, Banner, Card, EmptyState, Screen, StackHeader, StatusBadge } from "@/components/ui";
import type { FarmerInvoice } from "@/lib/types/invoice";
import { useFarmerInvoices } from "@/hooks/useFarmerInvoices";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { cn } from "@/lib/utils";

function invoiceTone(status: FarmerInvoice["status"]) {
  if (status === "overdue") return "danger" as const;
  if (status === "paid") return "success" as const;
  return "warning" as const;
}

function invoiceLabel(status: FarmerInvoice["status"], lang: "en" | "hi" | "ml") {
  const labels = {
    draft: { en: "Draft", hi: "ड्राफ्ट", ml: "ഡ്രാഫ്റ്റ്" },
    sent: { en: "Due", hi: "देय", ml: "നൽകേണ്ടത്" },
    overdue: { en: "Overdue", hi: "अतिदेय", ml: "കാലാവധി കഴിഞ്ഞു" },
    paid: { en: "Paid", hi: "भुगतान", ml: "അടച്ചു" },
  };
  return labels[status][lang];
}

export default function InvoicesListScreen() {
  const router = useRouter();
  const copy = useCopy();
  const language = useAppStore((s) => s.language);
  const { invoices, outstandingInr, error, reload } = useFarmerInvoices();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  return (
    <Screen scroll refreshing={refreshing} onRefresh={onRefresh} contentClassName={invoices.length === 0 ? "grow" : undefined}>
      <StackHeader
        title={copy("invoicesTitle")}
        kpis={[
          {
            label: copy("outstandingBalance"),
            value: `₹${outstandingInr.toLocaleString("en-IN")}`,
          },
          { label: "Invoices", value: String(invoices.length) },
          {
            label: "Due",
            value: String(invoices.filter((i) => i.status !== "paid").length),
          },
        ]}
      />

      {error ? <Banner title="Could not load invoices" message={error} className="mb-4" /> : null}

      {invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={copy("invoicesTitle")}
          description={copy("emptyInvoicesDescription")}
          fill
        />
      ) : (
        invoices.map((inv) => (
          <Card
            key={inv.id}
            className={cn("mb-3.5 border-2 border-border p-5", inv.status === "overdue" && "border-danger")}
            onPress={() => router.push(`/invoices/${inv.id}`)}
          >
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <AppText variant="subtitle">{inv.title}</AppText>
                <AppText variant="caption" className="mt-1 text-muted">
                  {inv.number}
                </AppText>
                <AppText variant="label" className="mt-2 tabular-nums">
                  ₹{inv.amountInr.toLocaleString("en-IN")}
                </AppText>
                <AppText variant="caption" className="mt-1">
                  {copy("dueDate")}: {inv.dueDateLabel}
                </AppText>
              </View>
              <StatusBadge label={invoiceLabel(inv.status, language)} tone={invoiceTone(inv.status)} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}