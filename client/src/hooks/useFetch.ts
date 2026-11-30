import { useEffect, useState } from "react";
import { api, apiList } from "../api/client";
import type { PageMeta } from "../api/client";

const message = (e: unknown) =>
  e instanceof Error ? e.message : "Gagal memuat data";

export function useFetch<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api<T>(path)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(message(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  return { data, loading, error, reload: () => setTick((t) => t + 1) };
}

export function useList<T>(path: string) {
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiList<T>(path)
      .then((r) => {
        if (cancelled) return;
        setItems(r.items);
        setMeta(r.meta);
      })
      .catch((e) => !cancelled && setError(message(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  return { items, meta, loading, error, reload: () => setTick((t) => t + 1) };
}
