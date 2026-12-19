import { useCallback, useEffect, useMemo, useState } from "react";
import { seedInvoices, type FarmerInvoice } from "@/data/seed/invoices";
import { fetchLiveInvoices } from "@/lib/api/invoices-live";
import { useLiveBackend } from "@/constants/app-config";
import { useAuthStore } from "@/stores/useAuthStore";

export function useFarmerInvoices() {
  const customerId = useAuthStore((s) => s.customerId);
  const [invoices, setInvoices] = useState<FarmerInvoice[]>(seedInvoices);
  const [source, setSource] = useState<"live" | "seed">("seed");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend || !customerId) {
      setInvoices(seedInvoices);
      setSource("seed");
      return;
    }
    setLoading(true);
    const result = await fetchLiveInvoices(customerId);
    setInvoices(result.invoices);
    setSource(result.source);
    setError(result.error ?? null);
    setLoading(false);
  }, [customerId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const outstandingInr = useMemo(
    () =>
      invoices
        .filter((i) => i.status !== "paid")
        .reduce((sum, i) => sum + i.amountInr, 0),
    [invoices],
  );

  const getById = useCallback(
    (id: string) => invoices.find((i) => i.id === id),
    [invoices],
  );

  const usingLive = useLiveBackend && source === "live" && Boolean(customerId);

  return {
    invoices,
    outstandingInr,
    loading,
    error,
    reload,
    getById,
    usingLive,
  };
}