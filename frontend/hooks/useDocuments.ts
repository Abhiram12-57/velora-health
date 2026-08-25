"use client";

import { useEffect, useState } from "react";
import { getDocuments } from "@/lib/api/medical-records";
import type { MedicalDocument } from "@/types/medical-record";

export function useDocuments() {
  const [data, setData] = useState<MedicalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const documents = await getDocuments();
        if (!ignore) {
          setData(documents);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load documents.");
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
