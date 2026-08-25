"use client";

import { useState } from "react";
import { sendMessage } from "@/lib/api/ai";
import type { ChatRequest, ConversationMessage } from "@/types/ai";

export function useChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<ConversationMessage | null>(null);

  async function submit(request: ChatRequest) {
    try {
      setLoading(true);
      const response = await sendMessage(request);
      setMessage(response.message);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send message.");
    } finally {
      setLoading(false);
    }
  }

  return { message, loading, error, submit, setMessage };
}
