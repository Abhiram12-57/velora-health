"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DocumentPreview, EmptyState, RecordTimeline } from "@/components/medical-records";
import { useMedicalRecord } from "@/hooks/useMedicalRecord";
import type { MedicalRecord as SharedMedicalRecord } from "@/types/medical-record";
import { useParams } from "next/navigation";

export default function MedicalRecordDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, loading, error } = useMedicalRecord(params.id);

  if (loading) {
    return (
      <DashboardShell title="Record Details" subtitle="Reusable medical record detail placeholder.">
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading record details…
        </div>
      </DashboardShell>
    );
  }

  const sharedRecord = data as SharedMedicalRecord | null;

  if (error || !sharedRecord) {
    return (
      <DashboardShell title="Record Details" subtitle="Reusable medical record detail placeholder.">
        <EmptyState title="Unable to load record details" description={error ?? "The requested record is unavailable."} />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title={sharedRecord.title} subtitle="Reusable medical record detail placeholder.">
      <div className="grid gap-6">
        <section className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label="Record summary">
          <p className="text-sm text-muted-foreground">{sharedRecord.summary}</p>
          <p className="mt-2 text-sm font-medium text-foreground">Status: {sharedRecord.status}</p>
        </section>
        <DocumentPreview title="Related documentation" summary="Document preview will be shown here as the shared module expands." />
        <RecordTimeline items={[]} />
      </div>
    </DashboardShell>
  );
}
