"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/patient/EmptyState";
import { PrescriptionCard } from "@/components/patient/PrescriptionCard";
import { getPrescriptions } from "@/lib/api/patient";
import { useEffect, useState } from "react";
import type { Prescription } from "@/types/patient";

export default function PrescriptionsPage() {
  const [data, setData] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const prescriptions = await getPrescriptions();
        if (!ignore) {
          setData(prescriptions);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load prescriptions.");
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
    <DashboardShell title="Prescriptions" subtitle="Reusable prescriptions foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading prescriptions…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load prescriptions" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No prescriptions yet" description="Prescriptions will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((prescription) => (
            <PrescriptionCard key={prescription.id} prescription={prescription} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
