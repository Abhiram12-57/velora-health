"use client";

import { useEffect, useState } from "react";
import { getDiagnoses } from "@/lib/api/medical-records";
import type { Diagnosis } from "@/types/medical-record";

export function useDiagnoses() {
  const [data, setData] = useState<Diagnosis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const diagnoses = await getDiagnoses();
        if (!ignore) {
          setData(diagnoses);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load diagnoses.");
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
