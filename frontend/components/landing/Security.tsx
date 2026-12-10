import { AlertTriangle, KeyRound, UserCheck } from "lucide-react";

const securityItems = [
  {
    icon: KeyRound,
    title: "Account access",
    description: "The application includes login and role-based workflows. These have not undergone an independent security review.",
  },
  {
    icon: AlertTriangle,
    title: "Prototype data",
    description: "Do not upload real medical records, passwords you use elsewhere, or other sensitive personal information.",
  },
  {
    icon: UserCheck,
    title: "Role-based screens",
    description: "Patient, clinician, and administrator screens are available for development review; access controls need formal security testing.",
  },
];

export default function Security() {
  return (
    <section id="security" className="py-20 sm:py-28 bg-card/40 border-y border-border/70 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div id="about" className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Current limitations</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Before using Velora
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Velora is an early prototype. It has not completed clinical, privacy, regulatory, or independent security review and is not ready for real patient data.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {securityItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 space-y-4"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
