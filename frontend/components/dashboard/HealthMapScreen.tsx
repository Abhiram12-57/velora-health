"use client";

import dynamic from "next/dynamic";

const MedicalVisualization = dynamic(
  () => import("@/components/dashboard/MedicalVisualization").then((module) => module.MedicalVisualization),
  { ssr: false, loading: () => <div role="status" className="min-h-64 animate-pulse rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Loading health map…</div> },
);

export function HealthMapScreen() {
  return <div className="mx-auto w-full max-w-5xl"><MedicalVisualization/></div>;
}
