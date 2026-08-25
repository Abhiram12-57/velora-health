"use client";

import { useEffect, useState } from "react";
import { analyzeSymptoms } from "@/lib/api/ai";
import type { SymptomAnalysis } from "@/types/ai";

export function useSymptomChecker() {
  const [data, setData] = useState<SymptomAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const analysis = await analyzeSymptoms();
        if (!ignore) {
          setData(analysis);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load symptom analysis.");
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
