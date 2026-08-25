"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, PromptSuggestions } from "@/components/ai";
import { useMedicalSummary } from "@/hooks/useMedicalSummary";
import { useState } from "react";
import { getPromptSuggestions } from "@/lib/api/ai";
import type { PromptSuggestion } from "@/types/ai";

export default function HealthAssistantPage() {
  const { data, loading, error } = useMedicalSummary();
  const [suggestions, setSuggestions] = useState<PromptSuggestion[]>([]);

  const handlePromptClick = async () => {
    const promptSuggestions = await getPromptSuggestions();
    setSuggestions(promptSuggestions);
  };

  return (
    <DashboardShell title="Health Assistant" subtitle="Reusable health assistant placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading health assistant summary…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load health assistant" description={error} />
      ) : data ? (
        <div className="space-y-4">
          <section className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label="Health assistant summary">
            <h2 className="font-medium text-foreground">{data.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{data.summary}</p>
          </section>
          <PromptSuggestions suggestions={suggestions.length > 0 ? suggestions : [{ id: "suggestion-1", label: "Summarize my care plan", description: "Request a concise overview of current care steps." }]} />
        </div>
      ) : (
        <EmptyState title="No health summary yet" description="A placeholder summary will appear here once the module is wired up." />
      )}
      <button type="button" className="mt-4 rounded-lg border border-border/70 px-3 py-2 text-sm text-foreground" onClick={handlePromptClick} aria-label="Refresh prompt suggestions">
        Refresh prompts
      </button>
    </DashboardShell>
  );
}
