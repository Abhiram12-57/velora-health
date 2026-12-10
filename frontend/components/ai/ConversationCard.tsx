import type { Conversation, ConversationListItem } from "@/types/ai";

interface ConversationCardProps {
  conversation: Conversation | ConversationListItem;
}

export function ConversationCard({ conversation }: Readonly<ConversationCardProps>) {
  const provider = "providerId" in conversation ? conversation.providerId : "Velora AI Assistant";
  const updated = "updatedAt" in conversation ? conversation.updatedAt : conversation.updated_at;

  return (
    <article className="rounded-xl border border-border/70 bg-card/80 p-4 transition hover:border-primary/40" aria-label={`Conversation ${conversation.title}`}>
      <h3 className="font-medium text-foreground">{conversation.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">Provider: {provider}</p>
      <p className="text-xs text-muted-foreground">Updated: {new Date(updated).toLocaleDateString()}</p>
    </article>
  );
}
