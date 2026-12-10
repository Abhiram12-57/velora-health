import Navbar from "@/components/landing/Navbar";
import Services from "@/components/landing/Services";
import VeloraAISection from "@/components/landing/VeloraAISection";
import MedicalDocsSection from "@/components/landing/MedicalDocsSection";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import Security from "@/components/landing/Security";
import AppointmentCTA from "@/components/landing/AppointmentCTA";
import Footer from "@/components/landing/Footer";

export default function ServicesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <div className="border-b border-border bg-card/40 px-4 py-12 text-center sm:py-16">
          <p className="mx-auto mb-5 max-w-3xl rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left text-xs leading-5 text-foreground">Early prototype: use fictional data only. Velora is not for medical care or emergencies. AI is educational and has not been clinically validated. Clinician profiles require manual review.</p>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Explore Velora</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Tools to support your health journey</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">See how records, appointments, and educational AI tools fit together in one health workspace.</p>
        </div>
        <Services />
        <HowItWorks />
        <MedicalDocsSection />
        <VeloraAISection />
        <Features />
        <Security />
        <AppointmentCTA />
      </main>
      <Footer />
    </div>
  );
}
