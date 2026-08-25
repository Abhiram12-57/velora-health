interface EmptyStateProps { title: string; description: string; }
export function EmptyState({ title, description }: Readonly<EmptyStateProps>) { return <section className="rounded-xl border border-dashed border-border/70 p-6 text-center" aria-live="polite"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{description}</p></section>; }
