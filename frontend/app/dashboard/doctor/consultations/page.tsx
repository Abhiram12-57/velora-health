"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ConsultationCard } from "@/components/doctor/ConsultationCard";
import { EmptyState } from "@/components/doctor/EmptyState";
import { getConsultations } from "@/lib/api/doctor";
import type { Consultation } from "@/types/doctor";

export default function DoctorConsultationsPage() {
  const [data, setData] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const consultations = await getConsultations();
        if (!ignore) {
          setData(consultations);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load consultations.");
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
    <DashboardShell title="Consultations" subtitle="Reusable consultations foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading consultations…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load consultations" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No consultations yet" description="Consultation cards will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((consultation) => (
            <ConsultationCard key={consultation.id} consultation={consultation} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
