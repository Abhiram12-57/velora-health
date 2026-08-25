import type { MedicalSummary } from "@/types/ai";

interface MedicalSummaryCardProps {
  summary: MedicalSummary;
}

export function MedicalSummaryCard({ summary }: Readonly<MedicalSummaryCardProps>) {
  return (
    <article className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label="Medical summary">
      <h3 className="font-medium text-foreground">{summary.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{summary.summary}</p>
      <p className="mt-3 text-xs uppercase tracking-wide text-muted-foreground">Confidence: {summary.confidence}</p>
    </article>
  );
}
