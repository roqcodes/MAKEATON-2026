import { useCallback, useEffect, useState } from "react";
import type { SeasonalPackage } from "@/lib/types/package";
import { fetchServicePackages } from "@/lib/api/packages-live";
import { useLiveBackend } from "@/constants/app-config";

export function usePackages() {
  const [packages, setPackages] = useState<SeasonalPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend) {
      setPackages([]);
      return;
    }
    setLoading(true);
    const result = await fetchServicePackages();
    setPackages(result.packages);
    setError(result.error ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { packages, loading, error, reload, getPackage: (id: string) => packages.find((p) => p.id === id) };
}