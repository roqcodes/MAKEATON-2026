import { useCallback, useEffect, useState } from "react";
import { fetchLiveBookings } from "@/lib/api/bookings-live";
import { useLiveBackend } from "@/constants/app-config";
import { useAuthStore } from "@/stores/useAuthStore";
import type { FarmerBooking } from "@/lib/booking-types";

export function useFarmerBookings(localBookings: FarmerBooking[]) {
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

  useEffect(() => {
    void reload();
  }, [reload]);

  const usingLive =
    useLiveBackend && Boolean(customerId && liveBookings !== null && !error);

  const bookings = usingLive ? liveBookings! : localBookings;

  return { bookings, loading, error, reload, usingLive };
}