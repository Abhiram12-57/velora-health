"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentList } from "@/components/appointments/AppointmentList";
import { EmptyState } from "@/components/appointments/EmptyState";
import { useUpcomingAppointments } from "@/hooks/useUpcomingAppointments";

export default function UpcomingAppointmentsPage() {
  const { data, loading, error } = useUpcomingAppointments();

  return (
    <DashboardShell title="Upcoming Appointments" subtitle="Reusable upcoming appointment foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading upcoming appointments…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load upcoming appointments" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No upcoming appointments" description="Upcoming appointments will appear here once available." />
      ) : (
        <AppointmentList appointments={data} />
      )}
    </DashboardShell>
  );
}
