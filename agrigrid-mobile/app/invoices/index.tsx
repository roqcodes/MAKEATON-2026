import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { ArrowLeft, FileText } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Card, EmptyState, IconButton, StatusBadge } from "@/components/ui";
import { DemoModeBanner } from "@/components/system/DemoModeBanner";
import type { FarmerInvoice } from "@/data/seed/invoices";
import { useFarmerInvoices } from "@/hooks/useFarmerInvoices";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { cn } from "@/lib/utils";
import { ScreenRoot } from "@/components/layout/ScreenRoot";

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
  const insets = useSafeAreaInsets(); // bottom scroll inset
  const copy = useCopy();
  const language = useAppStore((s) => s.language);
  const { invoices, outstandingInr, error, reload, usingLive } = useFarmerInvoices();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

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
          <AppText variant="label">{copy("invoicesTitle")}</AppText>
          <AppText variant="caption" muted>
            {copy("invoicesSubtitle")}
          </AppText>
        </View>
      </View>

      <AppScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <DemoModeBanner catalogSource={usingLive ? "live" : "seed"} apiError={error} />

        <View className="mb-4 rounded-lg border border-border bg-surface p-4">
          <AppText variant="caption" muted>
            {copy("outstandingBalance")}
          </AppText>
          <AppText variant="title" className="tabular-nums text-primary">
            ₹{outstandingInr.toLocaleString("en-IN")}
          </AppText>
          <AppText variant="caption" className="mt-2" muted>
            {copy("payAtYard")}
          </AppText>
        </View>

        {invoices.length === 0 ? (
          <EmptyState icon={FileText} title={copy("invoicesTitle")} />
        ) : (
          invoices.map((inv) => (
            <Card
              key={inv.id}
              className={cn("mb-3", inv.status === "overdue" && "border-danger")}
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
                <StatusBadge
                  label={invoiceLabel(inv.status, language)}
                  tone={invoiceTone(inv.status)}
                />
              </View>
            </Card>
          ))
        )}
      </AppScrollView>
    </ScreenRoot>
  );
}