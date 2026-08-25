"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState, PromptSuggestions, SymptomCard } from "@/components/ai";
import { useSymptomChecker } from "@/hooks/useSymptomChecker";
import { useState } from "react";
import { getPromptSuggestions } from "@/lib/api/ai";
import type { PromptSuggestion } from "@/types/ai";

export default function SymptomCheckerPage() {
  const { data, loading, error } = useSymptomChecker();
  const [suggestions, setSuggestions] = useState<PromptSuggestion[]>([]);

  const handlePromptClick = async () => {
    const promptSuggestions = await getPromptSuggestions();
    setSuggestions(promptSuggestions);
  };

  return (
    <DashboardShell title="Symptom Checker" subtitle="Reusable symptom checker placeholder.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading symptom analysis…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load symptom analysis" description={error} />
      ) : data ? (
        <div className="space-y-4">
          <SymptomCard analysis={data} />
          <PromptSuggestions suggestions={suggestions.length > 0 ? suggestions : [{ id: "suggestion-1", label: "Summarize my care plan", description: "Request a concise overview of current care steps." }]} />
        </div>
      ) : (
        <EmptyState title="No symptom analysis yet" description="A placeholder symptom analysis will appear here soon." />
      )}
      <button type="button" className="mt-4 rounded-lg border border-border/70 px-3 py-2 text-sm text-foreground" onClick={handlePromptClick} aria-label="Refresh prompt suggestions">
        Refresh prompts
      </button>
    </DashboardShell>
  );
}
