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
      return (
        <div className="rounded-xl border border-dashed border-border/70 bg-card/80 p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-lg">Patient Profile Setup Required</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Welcome to Velora Health! Please initialize your patient profile (phone, date of birth, blood group) to view your summary and access care tools.
            </p>
          </div>
          <a
            href="/dashboard/profile"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition hover:bg-primary/90"
          >
            Set Up Patient Profile
          </a>
        </div>
      );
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
