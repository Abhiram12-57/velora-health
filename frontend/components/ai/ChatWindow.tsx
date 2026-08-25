import type { ConversationMessage } from "@/types/ai";
import { ChatMessage } from "./ChatMessage";

interface ChatWindowProps {
  messages: ConversationMessage[];
}

export function ChatWindow({ messages }: Readonly<ChatWindowProps>) {
  return (
    <section className="rounded-xl border border-border/70 bg-background/70 p-4" aria-label="Chat window">
      <div className="space-y-3" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">Start a conversation to see placeholder responses here.</p>
        ) : (
          messages.map((message) => <ChatMessage key={message.id} message={message} />)
        )}
      </div>
    </section>
  );
}
