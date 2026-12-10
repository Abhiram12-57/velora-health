import { Activity, Brain, Calendar, FileText, Upload } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: Upload,
    title: "Upload & Connect",
    description: "Upload your prescriptions, metabolic panels, imaging scans, and past hospital summaries.",
  },
  {
    step: "02",
    icon: FileText,
    title: "Review extracted text",
    description: "Text extraction may be available for supported files. Check every value against the original document.",
  },
  {
    step: "03",
    icon: Brain,
    title: "Ask an educational question",
    description: "AI responses can be incomplete or incorrect. Do not use them to make treatment decisions.",
  },
  {
    step: "04",
    icon: Calendar,
    title: "Request an appointment",
    description: "Requests are subject to clinician review and are not confirmed until accepted.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-28 bg-card/40 border-y border-border/70 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Seamless Workflow</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            How Velora Health Operates
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            A prototype workflow for personal record organization and educational support.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-black text-primary/40">Step {step.step}</span>
                  </div>

                  <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
