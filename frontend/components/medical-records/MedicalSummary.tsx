interface SummarySection {
  title: string;
  paragraphs: string[];
  points: string[];
}

function cleanInlineMarkdown(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function parseSummary(summary: string): SummarySection[] {
  const sections: SummarySection[] = [];
  let current: SummarySection = { title: "Summary", paragraphs: [], points: [] };

  const saveCurrent = () => {
    if (current.paragraphs.length || current.points.length || current.title !== "Summary") {
      sections.push(current);
    }
  };

  for (const rawLine of summary.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      saveCurrent();
      current = { title: cleanInlineMarkdown(heading[1]), paragraphs: [], points: [] };
      continue;
    }

    const point = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (point) {
      current.points.push(cleanInlineMarkdown(point[1]));
      continue;
    }

    const paragraph = cleanInlineMarkdown(line.replace(/^>\s*/, ""));
    if (paragraph) current.paragraphs.push(paragraph);
  }

  saveCurrent();
  return sections.length ? sections : [{ title: "Summary", paragraphs: [cleanInlineMarkdown(summary)], points: [] }];
}

export function medicalSummaryPlainText(summary: string): string {
  return parseSummary(summary)
    .map((section) => [
      section.title === "Summary" ? "" : section.title,
      ...section.paragraphs,
      ...section.points.map((point) => `• ${point}`),
    ].filter(Boolean).join("\n"))
    .join("\n\n");
}

export function MedicalSummary({ summary }: Readonly<{ summary: string }>) {
  const sections = parseSummary(summary);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
      {sections.map((section, index) => (
        <section
          key={`${section.title}-${index}`}
          className="min-w-0 rounded-xl border border-border/70 bg-background/60 p-4"
        >
          {section.title !== "Summary" && (
            <h3 className="mb-2 break-words text-sm font-semibold text-foreground">{section.title}</h3>
          )}
          {section.paragraphs.length > 0 && (
            <div className="space-y-2 break-words text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
              {section.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex}>{paragraph}</p>
              ))}
            </div>
          )}
          {section.points.length > 0 && (
            <ul className="space-y-2 break-words pl-5 text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
              {section.points.map((point, pointIndex) => (
                <li key={pointIndex} className="list-disc marker:text-primary">{point}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
