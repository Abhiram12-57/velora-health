import type { Conversation } from "@/types/ai";

interface ConversationCardProps {
  conversation: Conversation;
}

export function ConversationCard({ conversation }: Readonly<ConversationCardProps>) {
  return (
    <article className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label={`Conversation ${conversation.title}`}>
      <h3 className="font-medium text-foreground">{conversation.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">Provider: {conversation.providerId}</p>
      <p className="text-sm text-muted-foreground">Updated: {conversation.updatedAt}</p>
    </article>
  );
}
