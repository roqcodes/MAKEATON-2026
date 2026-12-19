import { useCallback, useEffect, useState } from "react";
import type { CatalogItem } from "@/data/seed/catalog";
import { seedCatalog } from "@/data/seed/catalog";
import { fetchEquipmentCatalog } from "@/lib/api/catalog";

export function useEquipmentCatalog() {
  const [items, setItems] = useState<CatalogItem[]>(seedCatalog);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"live" | "seed">("seed");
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