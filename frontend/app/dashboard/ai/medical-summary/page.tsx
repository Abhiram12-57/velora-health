"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, MedicalSummaryCard, PromptSuggestions } from "@/components/ai";
import { useMedicalSummary } from "@/hooks/useMedicalSummary";
import { useState } from "react";
import { getPromptSuggestions } from "@/lib/api/ai";
import type { PromptSuggestion } from "@/types/ai";

export default function MedicalSummaryPage() {
  const { data, loading, error } = useMedicalSummary();
  const [suggestions, setSuggestions] = useState<PromptSuggestion[]>([]);

  const handlePromptClick = async () => {
    const promptSuggestions = await getPromptSuggestions();
    setSuggestions(promptSuggestions);
  };

  return (
    <DashboardShell title="Medical Summary" subtitle="Reusable medical summary placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading summary…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load summary" description={error} />
      ) : data ? (
        <div className="space-y-4">
          <MedicalSummaryCard summary={data} />
          <PromptSuggestions suggestions={suggestions.length > 0 ? suggestions : [{ id: "suggestion-1", label: "Summarize my care plan", description: "Request a concise overview of current care steps." }]} />
        </div>
      ) : (
        <EmptyState title="No summary available" description="A placeholder medical summary will appear here soon." />
      )}
      <button type="button" className="mt-4 rounded-lg border border-border/70 px-3 py-2 text-sm text-foreground" onClick={handlePromptClick} aria-label="Refresh prompt suggestions">
        Refresh prompts
      </button>
    </DashboardShell>
  );
}
