"use client";

import { useCallback, useEffect, useState } from "react";
import { getPatientProfile } from "@/lib/api/patient";
import type { Patient } from "@/types/patient";

export function usePatientProfile() {
  const [data, setData] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const profile = await getPatientProfile();
      setData(profile);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load profile.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}
