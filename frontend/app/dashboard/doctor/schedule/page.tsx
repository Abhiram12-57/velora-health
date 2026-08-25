"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/doctor/EmptyState";
import { ScheduleCard } from "@/components/doctor/ScheduleCard";
import { getSchedule } from "@/lib/api/doctor";
import type { DoctorSchedule } from "@/types/doctor";

export default function DoctorSchedulePage() {
  const [data, setData] = useState<DoctorSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const schedule = await getSchedule();
        if (!ignore) {
          setData(schedule);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load schedule.");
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
    <DashboardShell title="Schedule" subtitle="Reusable schedule foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading schedule…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load schedule" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No schedule entries" description="Doctor schedule entries will appear here once available." />
      ) : (
        <div className="grid gap-4">
          {data.map((item) => (
            <ScheduleCard key={item.id} schedule={item} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
