"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, NotificationPreferences } from "@/components/notifications";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";

export default function PreferencesPage() {
  const { data, loading, error, toggle } = useNotificationPreferences();

  return (
    <DashboardShell title="Preferences" subtitle="Reusable notification preferences placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading preferences…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load preferences" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No preferences configured" description="Preferences will appear here once available." />
      ) : (
        <NotificationPreferences preferences={data} onToggle={toggle} />
      )}
    </DashboardShell>
  );
}
