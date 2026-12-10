import { Bot, Calendar, FileText, HeartPulse, Bell, Shield } from "lucide-react";

export default function Services() {
  const services = [
    {
      icon: FileText,
      title: "Medical Document Vault",
      description:
        "Centralized encrypted storage for PDF reports, scans, and imaging with automatic metadata indexing and disk management.",
      badge: "Storage & OCR",
    },
    {
      icon: Bot,
      title: "Velora AI Explanation Engine",
      description:
        "Translates complex laboratory findings and diagnostic jargon into structured, easy-to-understand patient summaries.",
      badge: "Intelligent Insights",
    },
    {
      icon: Calendar,
      title: "Smart Appointment Scheduling",
      description:
        "Browse verified specialists by clinical department, discover real-time available time slots, and prevent double-booking.",
      badge: "Care Coordination",
    },
    {
      icon: Bell,
      title: "Persistent In-App Notifications",
      description:
        "Real-time alerts for booking confirmations, completed AI document analyses, and direct consultation updates.",
      badge: "Alerts & Status",
    },
    {
      icon: HeartPulse,
      title: "Health History & Prescriptions",
      description:
        "Maintain a unified clinical timeline of past doctor visits, diagnoses, active medication courses, and lab histories.",
      badge: "Care Continuity",
    },
    {
      icon: Shield,
      title: "Administrative Control Center",
      description:
        "Role-based oversight for user account governance, doctor scheduling controls, and platform audit compliance.",
      badge: "Governance",
    },
  ];

  return (
    <section id="services" className="py-20 sm:py-28 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Comprehensive Care Ecosystem</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Integrated Health Services Built for Patients & Clinicians
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Velora Health eliminates fragmented portals with an enterprise-grade platform uniting records, intelligence, and consultations.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className="group relative rounded-3xl border border-border bg-card/80 backdrop-blur-sm p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider rounded-full bg-muted px-2.5 py-1 text-muted-foreground group-hover:text-primary transition-colors">
                      {service.badge}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                    {service.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {service.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
