"use client";

import { useEffect, useState } from "react";
import { getMedicalRecord } from "@/lib/api/medical-records";
import type { MedicalRecord } from "@/types/medical-record";

export function useMedicalRecord(id: string) {
  const [data, setData] = useState<MedicalRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const record = await getMedicalRecord(id);
        if (!ignore) {
          setData(record);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load medical record.");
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
  }, [id]);

  return { data, loading, error };
}
