import Link from "next/link";
import { ArrowRight, Calendar, CheckCircle2, HeartPulse, Stethoscope, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DoctorsSection() {
  const departments = [
    {
      specialty: "Cardiology",
      desc: "Comprehensive heart health, ECG reviews, lipid management, and cardiovascular risk evaluation.",
      icon: HeartPulse,
    },
    {
      specialty: "General Medicine",
      desc: "Annual checkups, metabolic health, infection treatment, and ongoing preventive primary care.",
      icon: Stethoscope,
    },
    {
      specialty: "Orthopedics",
      desc: "Joint pain, musculoskeletal injuries, sports rehabilitation, and bone density management.",
      icon: UserCheck,
    },
    {
      specialty: "Neurology",
      desc: "Neurological evaluations, chronic migraine treatment, and nervous system health monitoring.",
      icon: HeartPulse,
    },
  ];

  return (
    <section id="doctors" className="py-20 sm:py-28 bg-card/40 border-y border-border/70 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Specialist Network</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Consult With Verified Healthcare Providers
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Discover verified doctors across diverse clinical specialties and book appointments directly through your health workspace.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {departments.map((dept) => {
            const Icon = dept.icon;
            return (
              <div
                key={dept.specialty}
                className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">{dept.specialty}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{dept.desc}</p>
                </div>

                <div className="pt-6">
                  <Link
                    href="/dashboard/appointments/book"
                    className="inline-flex items-center text-xs font-bold text-primary hover:underline"
                  >
                    <span>View Specialists</span>
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
