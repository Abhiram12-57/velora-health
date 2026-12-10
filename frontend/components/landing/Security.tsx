import { Database, KeyRound, Lock, ShieldCheck, UserCheck } from "lucide-react";

const securityItems = [
  {
    icon: KeyRound,
    title: "Bcrypt & JWT Security",
    description: "Industry-standard cryptographic hashing for passwords and rotating token material for session integrity.",
  },
  {
    icon: Lock,
    title: "Row-Level Patient Scoping",
    description: "Strict database authorization filters ensuring users can strictly access only their authorized clinical data.",
  },
  {
    icon: Database,
    title: "Isolated Local & Object Storage",
    description: "Encrypted disk and cloud storage boundaries preventing unauthorized document leaks.",
  },
  {
    icon: UserCheck,
    title: "Role-Based Access Control",
    description: "Explicit separation of scopes for Patient, Doctor, and System Administrator interfaces.",
  },
];

export default function Security() {
  return (
    <section id="security" className="py-20 sm:py-28 bg-card/40 border-y border-border/70 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Enterprise Security</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Security & Privacy at the Foundation
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Medical information demands zero-compromise protection. Velora Health implements defense-in-depth across every API route and database query.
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