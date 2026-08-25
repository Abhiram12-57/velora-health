import type { RecordTimelineItem } from "@/types/medical-record";

interface RecordTimelineProps {
  items: RecordTimelineItem[];
}

export function RecordTimeline({ items }: Readonly<RecordTimelineProps>) {
  return (
    <ol className="space-y-3" aria-label="Medical record timeline">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm">
          <div className="font-medium text-foreground">{item.title}</div>
          <div className="mt-1 text-muted-foreground">{item.date}</div>
          <p className="mt-2 text-muted-foreground">{item.description}</p>
        </li>
      ))}
    </ol>
  );
}
