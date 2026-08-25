"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ChatInput, ChatWindow, EmptyState, PromptSuggestions, TypingIndicator } from "@/components/ai";
import { useChat } from "@/hooks/useChat";
import { useState } from "react";
import { getPromptSuggestions } from "@/lib/api/ai";
import type { PromptSuggestion } from "@/types/ai";

export default function AIChatPage() {
  const { message, loading, error, submit } = useChat();
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<PromptSuggestion[]>([]);

  const handleSubmit = async () => {
    if (!draft.trim()) return;
    await submit({ message: draft, providerId: "openai", modelId: "placeholder-model" });
    const promptSuggestions = await getPromptSuggestions();
    setSuggestions(promptSuggestions);
    setDraft("");
  };

  return (
    <DashboardShell title="Chat" subtitle="Reusable chat placeholder for future providers.">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <ChatInput value={draft} onChange={setDraft} onSubmit={handleSubmit} />
          {loading ? <TypingIndicator /> : null}
          {error ? <EmptyState title="Unable to send message" description={error} /> : null}
          <ChatWindow messages={message ? [message] : []} />
        </div>
        <PromptSuggestions suggestions={suggestions.length > 0 ? suggestions : [{ id: "suggestion-1", label: "Summarize my care plan", description: "Request a concise overview of current care steps." }]} />
      </div>
    </DashboardShell>
  );
}
