"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, LabResultCard } from "@/components/medical-records";
import { useLabResults } from "@/hooks/useLabResults";

export default function LabResultsPage() {
  const { data, loading, error } = useLabResults();

  return (
    <DashboardShell title="Lab Results" subtitle="Reusable lab results foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading lab results…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load lab results" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No lab results found" description="Lab results will appear here once available." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((result) => (
            <LabResultCard key={result.id} result={result} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
