import type { SymptomAnalysis } from "@/types/ai";

interface SymptomCardProps {
  analysis: SymptomAnalysis;
}

export function SymptomCard({ analysis }: Readonly<SymptomCardProps>) {
  return (
    <article className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label="Symptom analysis">
      <h3 className="font-medium text-foreground">{analysis.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{analysis.summary}</p>
      <p className="mt-3 text-xs uppercase tracking-wide text-muted-foreground">Severity: {analysis.severity}</p>
    </article>
  );
}
