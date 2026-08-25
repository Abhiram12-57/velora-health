"use client";

import { useCallback, useEffect, useState } from "react";

export function useAdminData<T>(loader: () => Promise<T>, message: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await loader());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : message);
    } finally {
      setLoading(false);
    }
  }, [loader, message]);

  useEffect(() => {
    let cancelled = false;
    void loader().then((result) => {
      if (!cancelled) setData(result);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : message);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [loader, message]);

  return { data, loading, error, reload };
}
