"use client";

import { useEffect, useState } from "react";
import { getAppointmentHistory } from "@/lib/api/appointments";
import type { AppointmentHistory } from "@/types/appointment";

export function useAppointmentHistory() {
  const [data, setData] = useState<AppointmentHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const history = await getAppointmentHistory();
        if (!ignore) {
          setData(history);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load appointment history.");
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
