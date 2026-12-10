import { Star, User, HeartPulse } from "lucide-react";

export default function Testimonials() {
  const testimonials = [
    {
      name: "Dr. Arvind Ramesh",
      role: "Chief Cardiologist, Apollo Clinics",
      quote:
        "Velora Health has completely transformed how my patients present their previous lab reports. The AI summaries accurately highlight abnormal metrics, saving vital consultation time.",
      rating: 5,
    },
    {
      name: "Priya Sundaram",
      role: "Patient & Caregiver",
      quote:
        "Managing my father's multiple prescriptions and annual blood test PDFs used to be stressful. Velora's document vault and plain-English AI explanations gave our family true clarity.",
      rating: 5,
    },
    {
      name: "Dr. Maya Sen",
      role: "Internal Medicine Specialist",
      quote:
        "The smart appointment scheduling eliminates double-bookings entirely. Being able to review patient history timelines and past diagnoses before walking into the clinic is exceptional.",
      rating: 5,
    },
  ];

  return (
    <section id="testimonials" className="py-20 sm:py-28 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">User Experiences</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Trusted by Patients and Clinicians Alike
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Discover how Velora Health delivers real-world impact across consultations, document understanding, and care continuity.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="rounded-3xl border border-border bg-card/80 backdrop-blur-sm p-6 sm:p-8 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-foreground italic">
                  &quot;{t.quote}&quot;
                </p>
              </div>

              <div className="flex items-center gap-3 pt-6 border-t border-border mt-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">{t.name}</h4>
                  <p className="text-[11px] text-muted-foreground">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
