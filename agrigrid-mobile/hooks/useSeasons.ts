import { useCallback, useEffect, useState } from "react";
import type { CropSeason } from "@/lib/types/farm";
import { fetchCropSeasons } from "@/lib/api/seasons-live";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLiveBackend } from "@/constants/app-config";

export function useSeasons() {
  const customerId = useAuthStore((s) => s.customerId);
  const [seasons, setSeasons] = useState<CropSeason[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend || !customerId) {
      setSeasons([]);
      return;
    }
    setLoading(true);
    const result = await fetchCropSeasons(customerId);
    setSeasons(result.seasons);
    setError(result.error ?? null);
    setLoading(false);
  }, [customerId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { seasons, loading, error, reload };
}