"use client";

import { useMemo } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DoctorProfileCard } from "@/components/doctor/DoctorProfileCard";
import { DoctorSummaryCard } from "@/components/doctor/DoctorSummaryCard";
import { EmptyState } from "@/components/doctor/EmptyState";
import { useDoctorProfile } from "@/hooks/useDoctorProfile";

export default function DoctorDashboardPage() {
  const { data, loading, error } = useDoctorProfile();

  const content = useMemo(() => {
    if (loading) {
      return <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">Loading doctor summary…</div>;
    }

    if (error || !data) {
      return <EmptyState title="Unable to load doctor summary" description={error ?? "Please try again shortly."} />;
    }

    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <DoctorProfileCard doctor={data} />
        <DoctorSummaryCard doctor={data} />
      </div>
    );
  }, [data, error, loading]);

  return (
    <DashboardShell title="Doctor Dashboard" subtitle="A reusable foundation for doctor-focused workspace views.">
      {content}
    </DashboardShell>
  );
}
