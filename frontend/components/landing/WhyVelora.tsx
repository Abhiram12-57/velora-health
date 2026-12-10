import { Check, X, ShieldAlert, Sparkles, HeartPulse } from "lucide-react";

export default function WhyVelora() {
  const comparisons = [
    {
      feature: "Medical Record Storage",
      traditional: "Scattered paper files, physical envelopes, and disconnected hospital portals",
      velora: "Encrypted centralized document vault with automatic PDF and image OCR extraction",
    },
    {
      feature: "Lab Result Clarity",
      traditional: "Cryptic lab values and clinical jargon requiring manual deciphering",
      velora: "Grounded AI report summaries translating complex ranges into plain language",
    },
    {
      feature: "Doctor Appointments",
      traditional: "Manual phone calls, uncertainty over availability, frequent double-booking",
      velora: "Real-time doctor calendar discovery with database locking conflict prevention",
    },
    {
      feature: "Care Continuity",
      traditional: "Loss of prescription histories and previous consultation notes across visits",
      velora: "Unified longitudinal clinical timeline combining visits, diagnoses, and medicines",
    },
    {
      feature: "Patient Privacy",
      traditional: "Unclear data handling policies and vulnerable paper record access",
      velora: "Bcrypt hashing, single-use refresh token rotation, and row-level patient isolation",
    },
  ];

  return (
    <section id="why-velora" className="py-20 sm:py-28 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">The Velora Advantage</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Why Choose Velora Health?
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            See how Velora Health solves legacy healthcare fragmentation by unifying records, intelligence, and consultations.
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card/80 backdrop-blur-sm shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 text-foreground font-bold">
                <tr>
                  <th className="p-4 sm:p-5">Care Dimension</th>
                  <th className="p-4 sm:p-5 text-rose-600 dark:text-rose-400">Traditional Healthcare Systems</th>
                  <th className="p-4 sm:p-5 text-primary bg-primary/5">Velora Health Platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {comparisons.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-foreground">{row.feature}</td>
                    <td className="p-4 sm:p-5 text-muted-foreground">
                      <div className="flex items-start gap-2">
                        <X className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{row.traditional}</span>
                      </div>
                    </td>
                    <td className="p-4 sm:p-5 text-foreground bg-primary/5">
                      <div className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span className="font-semibold">{row.velora}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
