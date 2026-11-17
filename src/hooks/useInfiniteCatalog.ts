import { useCallback, useEffect, useRef, useState } from 'react';
import type { Product, ProductCategory } from '../types';
import { fetchCatalog } from '../services/api';

const MAX_EXTRA = 18;

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function useInfiniteCatalog({ category, q }: { category?: ProductCategory; q?: string }) {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const gen = useRef(0); // bumped on every filter change; responses from older generations are dropped
  const page = useRef(0);
  const busy = useRef(false);
  const done = useRef(false);
  const itemsRef = useRef<Product[]>([]);
  const filters = useRef({ category, q });
  filters.current = { category, q };

  const loadMore = useCallback(() => {
    if (busy.current || done.current) return;
    busy.current = true;
    const g = gen.current;
    setLoading(true);
    setError(null);
    fetchCatalog({ page: page.current + 1, ...filters.current })
      .then((r) => {
        if (g !== gen.current) return;
        if (r.degraded) { setError('Catalog unavailable right now.'); return; }
        page.current = r.page;
        const prev = itemsRef.current;
        const next = [...prev, ...r.items.filter((i) => !prev.some((p) => p.id === i.id))].slice(0, MAX_EXTRA);
        itemsRef.current = next;
        // The front page stops at ~30 products (12 curated + MAX_EXTRA).
        const more = r.hasMore && next.length < MAX_EXTRA;
        done.current = !more;
        setHasMore(more);
        setItems(next);
      })
      .catch(() => { if (g === gen.current) setError('Could not load more products.'); })
      .finally(() => {
        if (g !== gen.current) return;
        busy.current = false;
        setLoading(false);
      });
  }, []);

  // New filters: start over from page 1.
  useEffect(() => {
    gen.current++;
    page.current = 0;
    busy.current = false;
    done.current = false;
    itemsRef.current = [];
    setItems([]);
    setHasMore(true);
    loadMore();
  }, [category, q, loadMore]);

  // Re-created after every load so a sentinel that is still on screen fires again.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || loading || error || !hasMore || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) loadMore(); }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length, loading, error, hasMore, loadMore]);

  return { items, loading, hasMore, error, loadMore, retry: loadMore, sentinelRef };
}
