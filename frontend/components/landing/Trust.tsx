import { ShieldCheck, Lock, CheckCircle2, UserCheck } from "lucide-react";

export default function Trust() {
  const trustMetrics = [
    {
      icon: ShieldCheck,
      title: "HIPAA-Ready Architecture",
      description: "Encrypted PostgreSQL storage with bcrypt credential hashing and JWT access controls.",
    },
    {
      icon: Lock,
      title: "Strict Data Isolation",
      description: "Row-level database scoping ensures patients only ever view authorized medical records.",
    },
    {
      icon: CheckCircle2,
      title: "Grounded Medical Accuracy",
      description: "AI summaries and document answers use only verified report text without fabrication.",
    },
    {
      icon: UserCheck,
      title: "Verified Clinicians",
      description: "Dedicated doctor onboarding with license validation and schedule supervision.",
    },
  ];

  return (
    <section className="border-y border-border/70 bg-card/40 py-12 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {trustMetrics.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 p-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-foreground">{item.title}</h3>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
