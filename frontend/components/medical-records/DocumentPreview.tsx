interface DocumentPreviewProps {
  title: string;
  summary: string;
}

export function DocumentPreview({ title, summary }: Readonly<DocumentPreviewProps>) {
  return (
    <section className="rounded-xl border border-border/70 bg-muted/30 p-4" aria-label={`${title} preview`}>
      <h3 className="font-medium text-foreground">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{summary}</p>
    </section>
  );
}
