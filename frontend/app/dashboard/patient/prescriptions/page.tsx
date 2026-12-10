"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DrugInteractionChecker } from "@/components/patient/DrugInteractionChecker";
import { EmptyState } from "@/components/patient/EmptyState";
import { MedicationScheduleTracker } from "@/components/patient/MedicationScheduleTracker";
import { PrescriptionCard } from "@/components/patient/PrescriptionCard";
import { getPrescriptions } from "@/lib/api/patient";
import type { Prescription } from "@/types/patient";
import { CalendarCheck, FileText, Pill, ShieldAlert, Sparkles } from "lucide-react";

export default function PrescriptionsPage() {
  const [data, setData] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"prescriptions" | "schedule" | "interactions">("prescriptions");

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
    <DashboardShell
      title="Medications & Prescription Management"
      subtitle="Manage prescriptions, track daily intake adherence, and screen for adverse drug interactions."
    >
      <div className="space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveTab("prescriptions")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === "prescriptions"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-bold"
                : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Active Prescriptions ({data.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === "schedule"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-bold"
                : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Daily Pill Schedule</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("interactions")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === "interactions"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-bold"
                : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>AI Interaction & Allergy Screener</span>
          </button>
        </div>

        {/* Tab 1: Prescriptions Grid */}
        {activeTab === "prescriptions" && (
          <div>
            {loading ? (
              <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
                Loading prescriptions…
              </div>
            ) : error ? (
              <EmptyState title="Unable to load prescriptions" description={error} />
            ) : data.length === 0 ? (
              <EmptyState title="No prescriptions yet" description="Prescriptions will appear here once prescribed by your doctor." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.map((prescription) => (
                  <PrescriptionCard key={prescription.id} prescription={prescription} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Daily Pill Schedule & Adherence */}
        {activeTab === "schedule" && (
          <MedicationScheduleTracker prescriptions={data} />
        )}

        {/* Tab 3: AI Drug Interaction Checker */}
        {activeTab === "interactions" && (
          <DrugInteractionChecker prescriptions={data} />
        )}
      </div>
    </DashboardShell>
  );
}
