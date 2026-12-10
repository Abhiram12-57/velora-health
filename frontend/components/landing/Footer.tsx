import Link from "next/link";
import { HeartPulse, ShieldAlert } from "lucide-react";

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2 text-xl font-black text-foreground tracking-tight">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <HeartPulse className="h-5 w-5" />
              </div>
              <span>
                Velora<span className="text-primary">Health</span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
              Intelligent digital health platform engineered to securely unify medical records, streamline doctor consultations, and deliver patient-friendly AI clinical insights.
            </p>
          </div>

          {/* Nav Col 1: Platform */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Platform</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="#services" className="hover:text-primary transition">Services</Link>
              </li>
              <li>
                <Link href="#how-it-works" className="hover:text-primary transition">How It Works</Link>
              </li>
              <li>
                <Link href="#features" className="hover:text-primary transition">Features</Link>
              </li>
              <li>
                <Link href="#doctors" className="hover:text-primary transition">Doctors Network</Link>
              </li>
            </ul>
          </div>

          {/* Nav Col 2: Workspace */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Workspace</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/login" className="hover:text-primary transition">Patient Portal</Link>
              </li>
              <li>
                <Link href="/dashboard/appointments/book" className="hover:text-primary transition">Book Consultation</Link>
              </li>
              <li>
                <Link href="/dashboard/medical-records/documents" className="hover:text-primary transition">Document Vault</Link>
              </li>
              <li>
                <Link href="/dashboard/ai" className="hover:text-primary transition">AI Health Assistant</Link>
              </li>
            </ul>
          </div>

          {/* Nav Col 3: Security & Legal */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Governance</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="#security" className="hover:text-primary transition">Security & Privacy</Link>
              </li>
              <li>
                <Link href="#why-velora" className="hover:text-primary transition">About Velora</Link>
              </li>
              <li>
                <Link href="#testimonials" className="hover:text-primary transition">Testimonials</Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-primary transition">Doctor Sign In</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* AI Medical Safety Notice Box */}
        <div className="rounded-2xl border border-border bg-muted/40 p-4 sm:p-5 text-xs text-muted-foreground flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-primary shrink-0" />
          <p className="leading-relaxed">
            <strong>Medical Disclaimer:</strong> Velora Health provides automated text extraction and AI-assisted educational summaries for informational purposes only. The platform does not provide medical advice, professional diagnoses, or direct treatment plans. Always consult a licensed healthcare physician regarding health decisions.
          </p>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-8 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Velora Health. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="#security" className="hover:text-primary transition">Privacy Policy</Link>
            <Link href="#security" className="hover:text-primary transition">Terms of Service</Link>
            <Link href="#contact" className="hover:text-primary transition">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
