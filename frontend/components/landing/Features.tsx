import { Bot, CalendarDays, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  { icon: FileText, title: "Organize records", description: "Upload supported documents and review what is saved in your account. Verify extracted details against the original file." },
  { icon: Bot, title: "Ask educational questions", description: "Use the configured AI provider for general explanations. AI can be inaccurate and is not clinically validated." },
  { icon: CalendarDays, title: "Explore appointment requests", description: "Submit a request against an available schedule. It remains pending until a clinician reviews and accepts it." },
];

export default function Features() {
  return (
    <section id="features" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">What you can explore</span>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Three core workflows</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">These features are under development and have not been approved for clinical use.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="rounded-2xl border-border bg-card/80">
              <CardContent className="space-y-3 p-6">
                <Icon className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
