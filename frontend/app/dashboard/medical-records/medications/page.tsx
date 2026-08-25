"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, MedicationCard } from "@/components/medical-records";
import { useMedications } from "@/hooks/useMedications";

export default function MedicationsPage() {
  const { data, loading, error } = useMedications();

  return (
    <DashboardShell title="Medications" subtitle="Reusable medication foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading medications…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load medications" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No medications found" description="Medications will appear here once available." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((medication) => (
            <MedicationCard key={medication.id} medication={medication} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
