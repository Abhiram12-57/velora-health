"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AnnouncementCard, EmptyState } from "@/components/notifications";
import { useAnnouncements } from "@/hooks/useAnnouncements";

export default function AnnouncementsPage() {
  const { data, loading, error } = useAnnouncements();

  return (
    <DashboardShell title="Announcements" subtitle="Reusable announcements foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading announcements…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load announcements" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No announcements yet" description="Announcements will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((announcement) => (
            <AnnouncementCard key={announcement.id} announcement={announcement} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
