"use client";

import { useEffect, useState } from "react";
import { getAssignedPatients } from "@/lib/api/doctor";
import type { DoctorPatient } from "@/types/doctor";

export function useAssignedPatients() {
  const [data, setData] = useState<DoctorPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const patients = await getAssignedPatients();
        if (!ignore) {
          setData(patients);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load assigned patients.");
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
