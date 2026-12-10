"use client";

import { useState } from "react";
import { sendMessage } from "@/lib/api/ai";
import type { ChatRequest, ConversationMessage } from "@/types/ai";

export function useChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<ConversationMessage | null>(null);

  async function submit(request: ChatRequest): Promise<ConversationMessage | null> {
    try {
      setLoading(true);
      setError(null);
      const response = await sendMessage(request);
      setMessage(response.message);
      setError(null);
      return response.message;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send message.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { message, loading, error, submit, setMessage };
}
