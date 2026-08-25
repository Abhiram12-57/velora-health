"use client";

import { useEffect, useState } from "react";
import { getLabResults } from "@/lib/api/medical-records";
import type { LabResult } from "@/types/medical-record";

export function useLabResults() {
  const [data, setData] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const labResults = await getLabResults();
        if (!ignore) {
          setData(labResults);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load lab results.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, []);

  return { data, loading, error };
}
