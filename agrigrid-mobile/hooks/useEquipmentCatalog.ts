import { useCallback, useEffect, useState } from "react";
import type { CatalogItem } from "@/lib/types/catalog";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";
import { useAuthStore } from "@/stores/useAuthStore";

export function useEquipmentCatalog() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const session = useAuthStore((s) => s.session);
  const authReady = useAuthStore((s) => s.authReady);

  const reload = useCallback(async () => {
    setLoading(true);
    const result = await fetchEquipmentCatalog();
    setItems(result.items);
    setError(result.error ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void reload();
  }, [reload, authReady, session?.access_token]);

  return { items, loading: loading || !authReady, error, reload };
}