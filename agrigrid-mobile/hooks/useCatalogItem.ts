import { useEffect, useState } from "react";
import type { CatalogItem } from "@/lib/types/catalog";
import { resolveCatalogItem } from "@/lib/api/catalog";

export function useCatalogItem(id: string | undefined) {
  const [item, setItem] = useState<CatalogItem | undefined>();
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    void resolveCatalogItem(id).then((resolved) => {
      if (!cancelled) {
        setItem(resolved);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { item, loading };
}