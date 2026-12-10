import type { Conversation, ConversationListItem } from "@/types/ai";
import { ConversationCard } from "./ConversationCard";

interface ConversationListProps {
  conversations: (Conversation | ConversationListItem)[];
}

export function ConversationList({ conversations }: Readonly<ConversationListProps>) {
  return (
    <section className="space-y-3" aria-label="Conversations list">
      {conversations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No conversations yet.</p>
      ) : (
        conversations.map((conversation) => <ConversationCard key={conversation.id} conversation={conversation} />)
      )}
    </section>
  );
}
