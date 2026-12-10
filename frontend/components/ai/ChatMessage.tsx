"use client";

import { useState } from "react";
import type { ConversationMessage } from "@/types/ai";
import { Bot, Check, Copy, RotateCcw, ThumbsDown, ThumbsUp, User } from "lucide-react";

interface ChatMessageProps {
  message: ConversationMessage;
  onRegenerate?: () => void;
  isLastAssistantMessage?: boolean;
}

export function ChatMessage({ message, onRegenerate, isLastAssistantMessage }: Readonly<ChatMessageProps>) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"helpful" | "not_helpful" | null>(null);

  const isUser = message.role === "user";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const formattedTime = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div
      className={`group relative flex gap-3 p-4 rounded-2xl transition-all duration-200 ${
        isUser
          ? "ml-auto max-w-[85%] bg-primary text-primary-foreground shadow-sm"
          : "mr-auto max-w-[95%] bg-card/90 border border-border/80 text-card-foreground shadow-sm"
      }`}
    >
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${
          isUser
            ? "bg-primary-foreground/20 text-primary-foreground"
            : "bg-primary/10 text-primary border border-primary/20"
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Message Body */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-80">
          <div className="flex items-center gap-1.5 font-medium">
            <span>{isUser ? "You" : "Velora Health AI"}</span>
            {!isUser && message.source && (
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary border border-primary/20">
                {message.source === "velora_local_kb"
                  ? "Local Knowledge Base"
                  : message.source === "velora_doc_grounding"
                  ? "Report Grounded"
                  : message.provider || "AI Engine"}
              </span>
            )}
          </div>
          {formattedTime && <span className="text-[10px] tabular-nums">{formattedTime}</span>}
        </div>

        {/* Content (Render Markdown Lines) */}
        <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-line break-words">
          {message.content}
        </div>

        {/* Safety notice for Assistant */}
        {!isUser && message.safety_notice && (
          <p className="text-[11px] text-muted-foreground/80 italic pt-1 border-t border-border/40">
            {message.safety_notice}
          </p>
        )}

        {/* Actions Bar for Assistant */}
        {!isUser && (
          <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md p-1.5 hover:bg-muted/80 hover:text-foreground transition"
                title="Copy message"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span className="text-[10px]">{copied ? "Copied" : "Copy"}</span>
              </button>

              <button
                type="button"
                onClick={() => setFeedback("helpful")}
                className={`inline-flex items-center gap-1 rounded-md p-1.5 transition ${
                  feedback === "helpful"
                    ? "text-emerald-500 bg-emerald-500/10 font-medium"
                    : "hover:bg-muted/80 hover:text-foreground"
                }`}
                title="Helpful"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span className="text-[10px]">Helpful</span>
              </button>

              <button
                type="button"
                onClick={() => setFeedback("not_helpful")}
                className={`inline-flex items-center gap-1 rounded-md p-1.5 transition ${
                  feedback === "not_helpful"
                    ? "text-amber-500 bg-amber-500/10 font-medium"
                    : "hover:bg-muted/80 hover:text-foreground"
                }`}
                title="Not helpful"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span className="text-[10px]">Not helpful</span>
              </button>
            </div>

            {isLastAssistantMessage && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1 rounded-md p-1.5 hover:bg-muted/80 text-primary transition"
                title="Regenerate response"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="text-[10px]">Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
