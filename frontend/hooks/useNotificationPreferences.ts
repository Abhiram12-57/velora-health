"use client";

import { useEffect, useState } from "react";
import { getPreferences, updatePreferences } from "@/lib/api/notifications";
import type { NotificationPreference } from "@/types/notification";

export function useNotificationPreferences() {
  const [data, setData] = useState<NotificationPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const preferences = await getPreferences();
        if (!ignore) {
          setData(preferences);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load preferences.");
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

  async function toggle(id: string) {
    const next = data.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item));
    setData(next);
    await updatePreferences(next);
  }

  return { data, loading, error, toggle };
}
