"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, SupportConversation, SupportTicketCard } from "@/components/notifications";
import { useSupport } from "@/hooks/useSupport";

export default function SupportPage() {
  const { data, loading, error } = useSupport();

  return (
    <DashboardShell title="Support" subtitle="Reusable support foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading support tickets…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load support" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No support tickets yet" description="Support tickets will appear here once available." />
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4">
            {data.map((ticket) => (
              <SupportTicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
          <SupportConversation messages={[]} />
        </div>
      )}
    </DashboardShell>
  );
}
