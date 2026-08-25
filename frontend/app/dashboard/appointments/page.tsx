"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentList } from "@/components/appointments/AppointmentList";
import { EmptyState } from "@/components/appointments/EmptyState";
import { useAppointments } from "@/hooks/useAppointments";

export default function AppointmentsPage() {
  const { data, loading, error } = useAppointments();

  return (
    <DashboardShell title="Appointments" subtitle="Reusable appointment foundation for shared care workflows.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading appointments…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load appointments" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No appointments yet" description="Appointments will appear here as the shared module grows." />
      ) : (
        <AppointmentList appointments={data} />
      )}
    </DashboardShell>
  );
}
