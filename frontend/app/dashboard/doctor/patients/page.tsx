"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/doctor/EmptyState";
import { PatientCard } from "@/components/doctor/PatientCard";
import { useAssignedPatients } from "@/hooks/useAssignedPatients";

export default function DoctorPatientsPage() {
  const { data, loading, error } = useAssignedPatients();

  return (
    <DashboardShell title="My patients" subtitle="Patients assigned to your care team.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading assigned patients…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load patients" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No patients yet" description="Assigned patient cards will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((patient) => (
            <PatientCard key={patient.id} patient={patient} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
