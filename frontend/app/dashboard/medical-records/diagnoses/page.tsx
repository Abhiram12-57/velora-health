"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DiagnosisCard, EmptyState } from "@/components/medical-records";
import { useDiagnoses } from "@/hooks/useDiagnoses";

export default function DiagnosesPage() {
  const { data, loading, error } = useDiagnoses();

  return (
    <DashboardShell title="Diagnoses" subtitle="Reusable diagnoses foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading diagnoses…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load diagnoses" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No diagnoses found" description="Diagnoses will appear here once available." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((diagnosis) => (
            <DiagnosisCard key={diagnosis.id} diagnosis={diagnosis} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
