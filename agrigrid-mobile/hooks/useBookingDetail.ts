import { useCallback, useEffect, useState } from "react";
import type { FarmerBooking } from "@/lib/booking-types";
import { fetchLiveBookingById } from "@/lib/api/bookings-live";

export function useBookingDetail(bookingId: string | undefined) {
  const [booking, setBooking] = useState<FarmerBooking | undefined>();
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!bookingId) return;
    setLoading(true);
    const result = await fetchLiveBookingById(bookingId);
    setBooking(result.booking);
    setError(result.error ?? null);
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { booking, loading, error, reload };
}