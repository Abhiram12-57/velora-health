"use client";

import { useCallback, useEffect, useState } from "react";
import { getDocuments } from "@/lib/api/medical-records";
import type { MedicalDocument } from "@/types/medical-record";

export function useDocuments() {
  const [data, setData] = useState<MedicalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const documents = await getDocuments();
      setData(documents);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load documents.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}
