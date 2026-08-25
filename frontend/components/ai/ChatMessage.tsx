import type { ConversationMessage } from "@/types/ai";

interface ChatMessageProps {
  message: ConversationMessage;
}

export function ChatMessage({ message }: Readonly<ChatMessageProps>) {
  return (
    <article className="rounded-xl border border-border/70 bg-card/80 p-3" aria-label={`${message.role} message`}>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{message.role}</div>
      <p className="mt-2 text-sm text-foreground">{message.content}</p>
    </article>
  );
}
