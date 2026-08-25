"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DoctorProfileCard } from "@/components/doctor/DoctorProfileCard";
import { EmptyState } from "@/components/doctor/EmptyState";
import { useDoctorProfile } from "@/hooks/useDoctorProfile";

export default function DoctorProfilePage() {
  const { data, loading, error } = useDoctorProfile();

  return (
    <DashboardShell title="Doctor Profile" subtitle="Reusable profile foundation for doctor details.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading doctor profile…
        </div>
      ) : error || !data ? (
        <EmptyState title="Unable to load doctor profile" description={error ?? "Please try again shortly."} />
      ) : (
        <DoctorProfileCard doctor={data} />
      )}
    </DashboardShell>
  );
}
