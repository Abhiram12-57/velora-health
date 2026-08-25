"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AIStatusBadge, ChatInput, ChatWindow, ConversationList, EmptyState, LoadingConversation, PromptSuggestions, TypingIndicator } from "@/components/ai";
import { useChat } from "@/hooks/useChat";
import { useConversation } from "@/hooks/useConversation";
import { getPromptSuggestions } from "@/lib/api/ai";
import type { PromptSuggestion } from "@/types/ai";

export default function AIDashboardPage() {
  const { data: conversations, loading: conversationsLoading, error: conversationsError } = useConversation();
  const { message, loading: chatLoading, error: chatError, submit } = useChat();
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<PromptSuggestion[]>([]);

  const handleSubmit = async () => {
    if (!draft.trim()) return;
    await submit({ message: draft, providerId: "openai", modelId: "placeholder-model" });
    setDraft("");
    const promptSuggestions = await getPromptSuggestions();
    setSuggestions(promptSuggestions);
  };

  return (
    <DashboardShell title="AI Assistant" subtitle="Provider-agnostic AI foundation for future services.">
      <div className="flex flex-wrap items-center gap-3">
        <AIStatusBadge status={chatLoading ? "loading" : chatError ? "error" : "ready"} />
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-4">
          <ChatInput value={draft} onChange={setDraft} onSubmit={handleSubmit} />
          {chatLoading ? <TypingIndicator /> : null}
          {chatError ? <EmptyState title="Unable to send message" description={chatError} /> : null}
          <ChatWindow messages={message ? [message] : []} />
        </div>
        <div className="space-y-4">
          <PromptSuggestions suggestions={suggestions.length > 0 ? suggestions : [{ id: "suggestion-1", label: "Summarize my care plan", description: "Request a concise overview of current care steps." }]} />
          {conversationsLoading ? <LoadingConversation /> : null}
          {conversationsError ? <EmptyState title="Unable to load conversations" description={conversationsError} /> : null}
          {!conversationsLoading && !conversationsError ? <ConversationList conversations={conversations} /> : null}
        </div>
      </div>
    </DashboardShell>
  );
}
