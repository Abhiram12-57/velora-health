import Link from "next/link";
import { ArrowRight, Bot, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function VeloraAISection() {
  return (
    <section className="py-16 sm:py-20 bg-card/60 border-y border-border/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><Bot className="h-4 w-4" />Educational AI prototype</span>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Ask health questions in plain language.</h2>
          <p className="text-sm leading-6 text-muted-foreground">Velora can send your question to the configured AI provider. The answer may be incomplete or incorrect, and it is not a diagnosis or treatment recommendation.</p>
          <Button asChild className="gap-2"><Link href="/register">Create an account <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 text-sm leading-6 text-foreground">
          <p className="flex items-center gap-2 font-semibold"><ShieldAlert className="h-4 w-4 text-amber-600" />Use caution</p>
          <p className="mt-2 text-muted-foreground">Do not use AI output to make care decisions. Do not enter real medical records or identifying health details in this prototype. For urgent symptoms, contact local emergency services.</p>
        </div>
      </div>
    </section>
  );
}
