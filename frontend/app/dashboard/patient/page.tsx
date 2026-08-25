"use client";

import { useMemo } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/patient/EmptyState";
import { PatientProfileCard } from "@/components/patient/PatientProfileCard";
import { PatientSummaryCard } from "@/components/patient/PatientSummaryCard";
import { usePatientProfile } from "@/hooks/usePatientProfile";

export default function PatientDashboardPage() {
  const { data, loading, error } = usePatientProfile();

  const content = useMemo(() => {
    if (loading) {
      return <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">Loading patient summary…</div>;
    }

    if (error || !data) {
      return <EmptyState title="Unable to load patient summary" description={error ?? "Please try again shortly."} />;
    }

    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <PatientProfileCard patient={data} />
        <PatientSummaryCard patient={data} />
      </div>
    );
  }, [data, error, loading]);

  return (
    <DashboardShell title="Patient Dashboard" subtitle="A reusable foundation for patient-focused workspace views.">
      {content}
    </DashboardShell>
  );
}
