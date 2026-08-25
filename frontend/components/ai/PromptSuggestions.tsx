import type { PromptSuggestion } from "@/types/ai";

interface PromptSuggestionsProps {
  suggestions: PromptSuggestion[];
}

export function PromptSuggestions({ suggestions }: Readonly<PromptSuggestionsProps>) {
  return (
    <section className="space-y-2" aria-label="Prompt suggestions">
      <h3 className="text-sm font-semibold text-foreground">Suggested prompts</h3>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button key={suggestion.id} type="button" className="rounded-full border border-border/70 bg-card/80 px-3 py-2 text-sm text-foreground" aria-label={suggestion.label}>
            {suggestion.label}
          </button>
        ))}
      </div>
    </section>
  );
}
