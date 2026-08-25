"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ConversationList, EmptyState } from "@/components/ai";
import { useConversation } from "@/hooks/useConversation";

export default function AIHistoryPage() {
  const { data, loading, error } = useConversation();

  return (
    <DashboardShell title="History" subtitle="Reusable AI conversation history placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading conversation history…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load history" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No history yet" description="Conversation history will appear here once available." />
      ) : (
        <ConversationList conversations={data} />
      )}
    </DashboardShell>
  );
}
