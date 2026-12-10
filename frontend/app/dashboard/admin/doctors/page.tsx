"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DoctorTable, EmptyState, LoadingTable, Pagination } from "@/components/admin";
import { useDoctors } from "@/hooks/useDoctors";

export default function DoctorsPage() {
  const { data, loading, error, reload } = useDoctors();

  return (
    <DashboardShell title="Clinician review" subtitle="Review professional details before allowing a clinician profile to accept appointment requests.">
      <p className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">
        Review each license number with the relevant official licensing authority before approval. Velora does not validate credentials itself. Approval makes the profile visible in booking; it is a manual admin decision and should be recorded according to your organization’s review process.
      </p>
      {loading ? <LoadingTable /> : error ? <EmptyState title="Unable to load clinician profiles" description={error} /> : data?.data.length ? <><DoctorTable doctors={data.data} onVerificationChanged={reload} /><Pagination pagination={data.pagination} /></> : <EmptyState title="No clinician profiles found" description="Clinician registrations will appear here after they submit professional details." />}
    </DashboardShell>
  );
}
