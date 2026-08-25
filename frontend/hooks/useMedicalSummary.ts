"use client";

import { useEffect, useState } from "react";
import { generateMedicalSummary } from "@/lib/api/ai";
import type { MedicalSummary } from "@/types/ai";

export function useMedicalSummary() {
  const [data, setData] = useState<MedicalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const summary = await generateMedicalSummary();
        if (!ignore) {
          setData(summary);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load summary.");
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
