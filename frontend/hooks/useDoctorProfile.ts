"use client";

import { useEffect, useState } from "react";
import { getDoctorProfile } from "@/lib/api/doctor";
import type { Doctor } from "@/types/doctor";

export function useDoctorProfile() {
  const [data, setData] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const doctor = await getDoctorProfile();
        if (!ignore) {
          setData(doctor);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load doctor profile.");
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
