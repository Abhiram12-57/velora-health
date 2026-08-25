"use client";

import { useEffect, useState } from "react";
import { listSupportTickets } from "@/lib/api/notifications";
import type { SupportTicket } from "@/types/notification";

export function useSupport() {
  const [data, setData] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const tickets = await listSupportTickets();
        if (!ignore) {
          setData(tickets);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load support tickets.");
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
