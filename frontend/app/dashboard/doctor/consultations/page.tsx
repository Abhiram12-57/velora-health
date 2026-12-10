"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ConsultationCard } from "@/components/doctor/ConsultationCard";
import { EmptyState } from "@/components/doctor/EmptyState";
import { PreConsultationBrief } from "@/components/doctor/PreConsultationBrief";
import { getConsultations } from "@/lib/api/doctor";
import type { Consultation } from "@/types/doctor";
import { Sparkles, Stethoscope } from "lucide-react";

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
    <DashboardShell
      title="Doctor Clinical Consultations"
      subtitle="Manage your patient consultations, document examination notes, and review AI pre-consultation briefings."
    >
      <div className="space-y-6">
        {/* Clinician Fast Pre-Consultation Summary Card */}
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 to-teal-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">AI Pre-Consultation Briefing Engine</h3>
              <p className="text-xs text-muted-foreground">30-second synthesized summary of patient history, active meds, and chief complaints.</p>
            </div>
          </div>
          <PreConsultationBrief />
        </div>

        {loading ? (
          <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
            Loading consultations…
          </div>
        ) : error ? (
          <EmptyState title="Unable to load consultations" description={error} />
        ) : data.length === 0 ? (
          <EmptyState title="No consultations yet" description="Consultation cards will appear here once scheduled with patients." />
        ) : (
          <div className="grid gap-4">
            {data.map((consultation) => (
              <ConsultationCard key={consultation.id} consultation={consultation} />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
