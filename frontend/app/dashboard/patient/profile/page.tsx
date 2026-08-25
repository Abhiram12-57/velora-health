"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/patient/EmptyState";
import { PatientProfileCard } from "@/components/patient/PatientProfileCard";
import { usePatientProfile } from "@/hooks/usePatientProfile";

export default function PatientProfilePage() {
  const { data, loading, error } = usePatientProfile();

  return (
    <DashboardShell title="Patient Profile" subtitle="Reusable profile foundation for patient details.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading patient profile…
        </div>
      ) : error || !data ? (
        <EmptyState title="Unable to load patient profile" description={error ?? "Please try again shortly."} />
      ) : (
        <PatientProfileCard patient={data} />
      )}
    </DashboardShell>
  );
}
