"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, LoadingNotifications, NotificationBadge, NotificationFilter, NotificationList } from "@/components/notifications";
import { useNotifications } from "@/hooks/useNotifications";
export default function NotificationsPage() {
  const { data, loading, error, filter, setFilter, unreadCount, markRead, markAllRead } = useNotifications();

  const summary = useMemo(() => `${data.length} visible notifications`, [data.length]);

  return (
    <DashboardShell title="Notifications" subtitle="Reusable notifications foundation for future channels.">
      <div className="flex flex-wrap items-center gap-3">
        <NotificationBadge count={unreadCount} />
        {unreadCount > 0 ? <Button type="button" variant="outline" onClick={() => void markAllRead()}>Mark all as read</Button> : null}
        <p className="text-sm text-muted-foreground">{summary}</p>
      </div>
      <div className="mt-4 space-y-4">
        <NotificationFilter value={filter} onChange={setFilter} />
        {loading ? <LoadingNotifications /> : null}
        {error ? <EmptyState title="Unable to load notifications" description={error} /> : null}
        {!loading && !error && data.length === 0 ? <EmptyState title="No notifications yet" description="Notifications will appear here once available." /> : null}
        {!loading && !error && data.length > 0 ? <NotificationList notifications={data} onMarkRead={(id) => void markRead(id)} /> : null}
      </div>
    </DashboardShell>
  );
}
