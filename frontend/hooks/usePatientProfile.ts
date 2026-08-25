"use client";

import { useEffect, useState } from "react";
import { getPatientProfile } from "@/lib/api/patient";
import type { Patient } from "@/types/patient";

export function usePatientProfile() {
  const [data, setData] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const profile = await getPatientProfile();
        if (!ignore) {
          setData(profile);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load profile.");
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
