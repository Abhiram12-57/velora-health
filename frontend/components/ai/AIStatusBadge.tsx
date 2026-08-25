interface AIStatusBadgeProps {
  status: "ready" | "loading" | "error";
}

export function AIStatusBadge({ status }: Readonly<AIStatusBadgeProps>) {
  return (
    <span className="inline-flex w-fit rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-medium uppercase tracking-wide text-foreground" aria-label={`AI status ${status}`}>
      {status}
    </span>
  );
}
