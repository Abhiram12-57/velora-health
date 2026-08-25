"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/appointments/EmptyState";
import { useAppointmentHistory } from "@/hooks/useAppointmentHistory";

export default function AppointmentHistoryPage() {
  const { data, loading, error } = useAppointmentHistory();

  return (
    <DashboardShell title="Appointment History" subtitle="Reusable appointment history foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading appointment history…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load appointment history" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No history yet" description="Past appointments will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((entry) => (
            <div key={entry.id} className="rounded-xl border border-border/70 bg-card/80 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">{entry.title}</p>
              <p>Scheduled: {new Date(entry.startsAt).toLocaleString()}</p>
              <p>Doctor: {entry.doctorName}</p>
              <p>Status: {entry.status}</p>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
