import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { FarmerInvoice } from "@/lib/types/invoice";
import { fetchLiveInvoices } from "@/lib/api/invoices-live";
import { useLiveBackend } from "@/constants/app-config";
import { useAuthStore } from "@/stores/useAuthStore";
import { supabase } from "@/lib/supabase";

export function useFarmerInvoices() {
  const channelSuffix = useId();
  const customerId = useAuthStore((s) => s.customerId);
  const [invoices, setInvoices] = useState<FarmerInvoice[]>([]);
  const [source, setSource] = useState<"live" | "seed">("live");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend || !customerId) {
      setInvoices([]);
      setSource("live");
      return;
    }
    setLoading(true);
    const result = await fetchLiveInvoices(customerId);
    setInvoices(result.invoices);
    setSource(result.source);
    setError(result.error ?? null);
    setLoading(false);
  }, [customerId]);

  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const client = supabase;
    if (!useLiveBackend || !customerId || !client) return;
    const channel = client
      .channel(`farmer-invoices:${customerId}:${channelSuffix}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "invoices", filter: `customer_id=eq.${customerId}` },
        () => void reloadRef.current(),
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [channelSuffix, customerId]);

  const outstandingInr = useMemo(
    () =>
      invoices
        .filter((i) => i.status !== "paid" && i.status !== "draft")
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