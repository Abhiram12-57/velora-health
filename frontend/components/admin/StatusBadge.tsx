interface StatusBadgeProps { status: string; }
export function StatusBadge({ status }: Readonly<StatusBadgeProps>) { return <span className="rounded-full border border-border/70 px-2 py-1 text-xs font-medium capitalize text-muted-foreground">{status}</span>; }
