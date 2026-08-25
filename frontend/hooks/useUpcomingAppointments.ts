"use client";

import { useEffect, useState } from "react";
import { getUpcomingAppointments } from "@/lib/api/appointments";
import type { Appointment } from "@/types/appointment";

export function useUpcomingAppointments() {
  const [data, setData] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const appointments = await getUpcomingAppointments();
        if (!ignore) {
          setData(appointments);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load upcoming appointments.");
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
