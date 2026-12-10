import Link from "next/link";
import { ArrowRight, Calendar, HeartPulse, Sparkles, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppointmentCTA() {
  return (
    <section className="py-16 sm:py-24 relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-br from-teal-900 via-slate-900 to-slate-950 p-8 sm:p-12 lg:p-16 text-white shadow-2xl border border-teal-500/30 overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute -top-32 -right-32 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-6 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-500/40 px-3.5 py-1 text-xs font-semibold text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ready for Modern Healthcare?</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              Start Your Intelligent Health Journey Today.
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Create your account to organize your medical documents, consult with verified specialists, and receive instant AI clinical explanations.
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2">
              <Button asChild size="lg" className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold shadow-xl shadow-teal-500/25 h-12 px-6">
                <Link href="/dashboard/appointments/book" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Book an Appointment</span>
                </Link>
              </Button>

              <Button asChild size="lg" variant="outline" className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-white font-semibold h-12 px-6">
                <Link href="/register">Create Free Account</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
