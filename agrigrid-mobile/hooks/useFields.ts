import { useCallback, useEffect, useState } from "react";
import type { FarmField } from "@/lib/types/farm";
import { fetchFarmFields } from "@/lib/api/fields-live";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLiveBackend } from "@/constants/app-config";

export function useFields() {
  const customerId = useAuthStore((s) => s.customerId);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!useLiveBackend || !customerId) {
      setFields([]);
      return;
    }
    setLoading(true);
    const result = await fetchFarmFields(customerId);
    setFields(result.fields);
    setError(result.error ?? null);
    setLoading(false);
  }, [customerId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { fields, loading, error, reload };
}