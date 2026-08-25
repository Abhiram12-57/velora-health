import { AlertCircle } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: Readonly<EmptyStateProps>) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status" aria-live="polite">
      <div className="flex items-center gap-2 font-medium text-foreground">
        <AlertCircle className="h-4 w-4" />
        {title}
      </div>
      <p>{description}</p>
    </div>
  );
}
