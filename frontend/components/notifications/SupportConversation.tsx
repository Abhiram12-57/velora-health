import type { SupportMessage } from "@/types/notification";

interface SupportConversationProps {
  messages: SupportMessage[];
}

export function SupportConversation({ messages }: Readonly<SupportConversationProps>) {
  return (
    <section className="space-y-3" aria-label="Support conversation">
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">No support messages yet.</p>
      ) : (
        messages.map((message) => (
          <div key={message.id} className="rounded-xl border border-border/70 bg-card/80 p-3 text-sm text-foreground" aria-label={`${message.sender} message`}>
            <div className="font-medium">{message.sender}</div>
            <p className="mt-2 text-muted-foreground">{message.body}</p>
          </div>
        ))
      )}
    </section>
  );
}
