"use client";

import { useCallback, useEffect, useState } from "react";
import { createConversation, deleteConversation, listConversations, renameConversation } from "@/lib/api/ai";
import type { ConversationListItem } from "@/types/ai";

export function useConversation() {
  const [data, setData] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (search?: string) => {
    try {
      setLoading(true);
      const conversations = await listConversations(search);
      setData(conversations);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  const create = useCallback(async (title?: string) => {
    try {
      const conv = await createConversation(title);
      await refresh();
      return conv;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create conversation.");
      return null;
    }
  }, [refresh]);

  const rename = useCallback(async (id: string, title: string) => {
    try {
      await renameConversation(id, title);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename conversation.");
    }
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    try {
      await deleteConversation(id);
      setData((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete conversation.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, error, refresh, create, rename, remove };
}
