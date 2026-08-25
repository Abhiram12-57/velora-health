import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, ShieldCheck, FileText, Brain } from "lucide-react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-white">
      <div className="mx-auto max-w-7xl px-6 py-24 lg:flex lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <span className="rounded-full bg-emerald-100 px-4 py-1 text-sm font-medium text-emerald-700">
            AI-Powered Personal Health Platform
          </span>

          <h1 className="mt-6 text-5xl font-extrabold leading-tight tracking-tight text-gray-900">
            Your Complete
            <span className="text-emerald-600"> Digital Health </span>
            Companion
          </h1>

          <p className="mt-6 text-lg leading-8 text-gray-600">
            Securely store, organize, and understand your medical records in one
            place. Velora Health helps you make sense of prescriptions,
            laboratory reports, and your lifelong health history using AI.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild size="lg" className="gap-2"><Link href="/register">Get Started<ArrowRight className="h-5 w-5" /></Link></Button>

            <Button asChild size="lg" variant="outline"><Link href="#features">Learn More</Link></Button>
          </div>

          <div className="mt-12 flex flex-wrap gap-6 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Privacy First
            </div>

            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              Smart Medical Records
            </div>

            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-emerald-600" />
              AI Report Explanations
            </div>
          </div>
        </div>

        <div className="mt-16 lg:mt-0">
          <div className="rounded-3xl border bg-white p-10 shadow-2xl">
            <div className="space-y-6">
              <div className="rounded-xl bg-emerald-100 p-4">
                📄 Medical Reports
              </div>

              <div className="rounded-xl bg-blue-100 p-4">
                🤖 AI Health Assistant
              </div>

              <div className="rounded-xl bg-purple-100 p-4">
                📈 Health Timeline
              </div>

              <div className="rounded-xl bg-orange-100 p-4">
                💊 Medication Tracker
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
