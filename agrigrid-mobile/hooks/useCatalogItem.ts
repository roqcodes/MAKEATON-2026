import { useEffect, useState } from "react";
import type { CatalogItem } from "@/data/seed/catalog";
import { getCatalogItem } from "@/data/seed/catalog";
import { resolveCatalogItem } from "@/lib/api/catalog";

export function useCatalogItem(id: string | undefined) {
  const [item, setItem] = useState<CatalogItem | undefined>(
    id ? getCatalogItem(id) : undefined,
  );
  const [loading, setLoading] = useState(Boolean(id && !item));

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const mock = getCatalogItem(id);
    if (mock) {
      setItem(mock);
      setLoading(false);
      return;
    }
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