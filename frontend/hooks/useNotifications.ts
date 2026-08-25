"use client";

import { useEffect, useMemo, useState } from "react";
import { getNotifications, markAllAsRead, markAsRead } from "@/lib/api/notifications";
import type { Notification, NotificationFilter } from "@/types/notification";

export function useNotifications() {
  const [data, setData] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<NotificationFilter>({ status: "all", type: "all", searchTerm: "" });

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const notifications = await getNotifications();
        if (!ignore) {
          setData(notifications);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load notifications.");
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

  const filtered = useMemo(() => {
    const term = filter.searchTerm.toLowerCase();
    return data.filter((notification) => {
      const matchesStatus = filter.status === "all" || notification.status === filter.status;
      const matchesType = filter.type === "all" || notification.type === filter.type;
      const matchesSearch = term.length === 0 || notification.title.toLowerCase().includes(term) || notification.message.toLowerCase().includes(term);
      return matchesStatus && matchesType && matchesSearch;
    });
  }, [data, filter]);

  async function markRead(id: string) {
    await markAsRead(id);
    setData((current) => current.map((item) => item.id === id ? { ...item, status: "read" } : item));
  }

  async function markAllRead() {
    await markAllAsRead();
    setData((current) => current.map((item) => ({ ...item, status: "read" })));
  }

  const unreadCount = data.filter((notification) => notification.status === "unread").length;

  return { data: filtered, loading, error, filter, setFilter, unreadCount, markRead, markAllRead };
}
