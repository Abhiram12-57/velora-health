import { Activity, Bot, Calendar, FileText, Lock, Pill, Search, ShieldCheck, UserCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: FileText,
    title: "Encrypted Document Vault",
    description: "Store laboratory tests, imaging scans, and prescriptions with automated metadata management.",
  },
  {
    icon: Bot,
    title: "AI Diagnostic Explanations",
    description: "Transform complex medical abbreviations and reference intervals into accessible, patient-friendly insights.",
  },
  {
    icon: Calendar,
    title: "Doctor Availability & Booking",
    description: "Real-time calendar slot querying with database locking to prevent double-booking conflicts.",
  },
  {
    icon: Activity,
    title: "Interactive Health Timeline",
    description: "Chronological overview of past doctor visits, recorded clinical diagnoses, and medical reports.",
  },
  {
    icon: Pill,
    title: "Prescription Management",
    description: "Review exact dosages, frequencies, duration days, and doctor notes in one unified view.",
  },
  {
    icon: Lock,
    title: "Zero-Trust Data Protection",
    description: "Single-use refresh token rotation, bcrypt password hashing, and row-level access control.",
  },
];

export default function Features() {
  return (
    <section id="features" className="py-20 sm:py-28 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Key Capabilities</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Engineered for Modern Healthcare Reliability
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Every feature in Velora Health is designed with clinical security, patient clarity, and doctor efficiency in mind.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 rounded-3xl"
              >
                <CardContent className="p-6 sm:p-7 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">{feature.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}