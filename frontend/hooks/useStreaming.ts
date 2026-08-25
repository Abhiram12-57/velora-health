"use client";

import { useState } from "react";
import { streamMessage } from "@/lib/api/ai";
import type { ChatRequest, StreamingChunk } from "@/types/ai";

export function useStreaming() {
  const [chunks, setChunks] = useState<StreamingChunk[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(request: ChatRequest) {
    try {
      setLoading(true);
      const stream = await streamMessage(request);
      setChunks(stream);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to stream response.");
    } finally {
      setLoading(false);
    }
  }

  return { chunks, loading, error, run };
}
