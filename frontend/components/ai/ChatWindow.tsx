"use client";

import { useEffect, useRef } from "react";
import type { ConversationMessage } from "@/types/ai";
import { ChatMessage } from "./ChatMessage";

interface ChatWindowProps {
  messages: ConversationMessage[];
  onRegenerate?: () => void;
}

export function ChatWindow({ messages, onRegenerate }: Readonly<ChatWindowProps>) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const lastAssistantIndex = messages.reduce((lastIdx, m, idx) => (m.role === "assistant" ? idx : lastIdx), -1);

  return (
    <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1" role="log" aria-live="polite">
      {messages.length === 0 ? (
        <div className="text-center py-12 text-sm text-muted-foreground">
          No messages yet. Ask a question or select a suggested topic to begin.
        </div>
      ) : (
        messages.map((message, idx) => (
          <ChatMessage
            key={message.id || `msg-${idx}`}
            message={message}
            onRegenerate={onRegenerate}
            isLastAssistantMessage={idx === lastAssistantIndex}
          />
        ))
      )}
      <div ref={bottomRef} />
    </div>
  );
}
