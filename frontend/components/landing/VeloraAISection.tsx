"use client";

import Link from "next/link";
import { ArrowRight, Bot, CheckCircle2, MessageSquare, ShieldAlert, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function VeloraAISection() {
  const promptChips = [
    { text: "I have knee pain", hint: "Explores causes & self-care" },
    { text: "Explain my blood test", hint: "Clarifies lab reference values" },
    { text: "Summarize my report", hint: "Extracts key clinical findings" },
    { text: "What should I ask my doctor?", hint: "Prepares consultation questions" },
    { text: "What does this medication do?", hint: "Explains dosage & instructions" },
  ];

  return (
    <section className="py-20 sm:py-28 bg-card/60 border-y border-border/70 relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left Column: AI Capability Explanation */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              <span>CORE AI ENGINE</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              Velora AI — <span className="text-primary">Understand Your Health Better</span>.
            </h2>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Medical reports are filled with complex lab metrics, chemical names, and clinical abbreviations. Velora AI translates your records into clear, empathetic, and patient-centric explanations.
            </p>

            <div className="space-y-3 text-xs text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">Pluggable Provider Architecture:</strong> Connects to Google Gemini or OpenAI with instantaneous fallback to the offline Velora Medical Knowledge Base.
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">Strict Clinical Safety:</strong> AI insights are educational summaries grounded only in verified document text, explicitly preventing fake diagnoses.
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">Interactive Document Q&A:</strong> Ask granular questions like &quot;What is my hemoglobin level?&quot; and receive accurate, extracted laboratory values.
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Button asChild size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-md gap-2">
                <Link href="/dashboard/ai">
                  <span>Try Velora AI Assistant</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Right Column: Interactive AI Demonstration Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Velora AI Consultation Interface</h3>
                    <p className="text-[11px] text-muted-foreground">Context-Aware Health Explorer</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                  <Zap className="h-3 w-3" />
                  <span>Online</span>
                </div>
              </div>

              {/* Sample Prompt Chips */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Common Health Topics</p>
                <div className="flex flex-wrap gap-2">
                  {promptChips.map((chip) => (
                    <Link
                      key={chip.text}
                      href="/dashboard/ai"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground hover:border-primary/50 hover:bg-primary/5 transition font-medium"
                    >
                      <MessageSquare className="h-3 w-3 text-primary" />
                      <span>{chip.text}</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Simulated Sample Grounded Response */}
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-primary">
                  <span>Query: &quot;I have knee pain&quot;</span>
                  <span className="text-[10px] text-muted-foreground">Knowledge Base Grounded</span>
                </div>
                <p className="text-xs text-foreground leading-relaxed">
                  Common causes of knee pain include muscle strain, ligament sprains, patellofemoral pain, or mild inflammation. Gentle rest, ice therapy, and avoiding high impact can help. If you experience severe swelling, inability to bear weight, or numbness, consult a physician promptly.
                </p>
              </div>

              {/* Disclaimer Notice */}
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-amber-900 dark:text-amber-300 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Safety Notice:</strong> Educational explanations only. Does not replace professional medical diagnosis or clinical treatment.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
