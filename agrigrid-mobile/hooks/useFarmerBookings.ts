import { useCallback, useEffect, useId, useRef, useState } from "react";
import { fetchLiveBookings } from "@/lib/api/bookings-live";
import { useLiveBackend } from "@/constants/app-config";
import { useAuthStore } from "@/stores/useAuthStore";
import type { FarmerBooking } from "@/lib/booking-types";
import { supabase } from "@/lib/supabase";

export function useFarmerBookings() {
  const channelSuffix = useId();
  const customerId = useAuthStore((s) => s.customerId);
  const [liveBookings, setLiveBookings] = useState<FarmerBooking[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend || !customerId) {
      setLiveBookings(null);
      return;
    }
    setLoading(true);
    const { bookings, error: err } = await fetchLiveBookings(customerId);
    setLiveBookings(bookings);
    setError(err ?? null);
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
      .channel(`farmer-bookings:${customerId}:${channelSuffix}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `customer_id=eq.${customerId}` },
        () => void reloadRef.current(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tool_rentals", filter: `customer_id=eq.${customerId}` },
        () => void reloadRef.current(),
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [channelSuffix, customerId]);

  const usingLive =
    useLiveBackend && Boolean(customerId && liveBookings !== null && !error);

  const bookings = useLiveBackend ? (liveBookings ?? []) : [];

  return { bookings, loading, error, reload, usingLive };
}