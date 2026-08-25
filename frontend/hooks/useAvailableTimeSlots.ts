"use client";

import { useEffect, useState } from "react";
import { getAvailableTimeSlots } from "@/lib/api/appointments";
import type { TimeSlot } from "@/types/appointment";

export function useAvailableTimeSlots(doctorId?: number, appointmentDate?: string) {
  const [data, setData] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        if (!doctorId || !appointmentDate) {
          if (!ignore) {
            setData([]);
            setError(null);
            setLoading(false);
          }
          return;
        }
        setLoading(true);
        const slots = await getAvailableTimeSlots(doctorId, appointmentDate);
        if (!ignore) {
          setData(slots);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load available time slots.");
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
  }, [appointmentDate, doctorId]);

  return { data, loading, error };
}
