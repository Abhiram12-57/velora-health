"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/patient/EmptyState";
import { ReportCard } from "@/components/patient/ReportCard";
import { getReports } from "@/lib/api/patient";
import { useEffect, useState } from "react";
import type { MedicalReport } from "@/types/patient";

export default function ReportsPage() {
  const [data, setData] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const reports = await getReports();
        if (!ignore) {
          setData(reports);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load reports.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <DashboardShell title="Reports" subtitle="Reusable reports foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading reports…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load reports" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No reports yet" description="Reports will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
