import { useCallback, useEffect, useState } from "react";
import type { CatalogItem } from "@/lib/types/catalog";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";

export function useEquipmentCatalog() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"live" | "seed">("live");
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const result = await fetchEquipmentCatalog();
    setItems(result.items);
    setSource(result.source);
    setError(result.error ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, loading, source, error, reload };
}