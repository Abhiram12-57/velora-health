"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, InboxCard } from "@/components/notifications";
import { useNotifications } from "@/hooks/useNotifications";

export default function InboxPage() {
  const { data, loading, error } = useNotifications();

  return (
    <DashboardShell title="Inbox" subtitle="Reusable inbox placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading inbox…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load inbox" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="Inbox is empty" description="Inbox messages will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((notification) => (
            <InboxCard key={notification.id} message={{ id: notification.id, sender: "Care Team", subject: notification.title, preview: notification.message, unread: notification.status === "unread", createdAt: notification.createdAt }} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
