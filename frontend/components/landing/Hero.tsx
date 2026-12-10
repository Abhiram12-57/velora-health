import Link from "next/link";
import { ArrowRight, CalendarDays, FileText, HeartPulse, Sparkles } from "lucide-react";

const previewItems = [
  { icon: FileText, title: "Health records", detail: "Reports and documents" },
  { icon: CalendarDays, title: "Care timeline", detail: "Visits and next steps" },
  { icon: Sparkles, title: "Questions for your doctor", detail: "Make visits easier to prepare for" },
];

export default function Hero() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-background">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_30%,color-mix(in_srgb,var(--primary)_13%,transparent),transparent_48%)]" />
        <svg aria-hidden="true" viewBox="0 0 1440 260" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full opacity-25 sm:h-48">
          <path d="M0 170 H300 Q330 170 350 150 T400 170 H650 L690 170 L715 110 L740 222 L770 40 L800 184 L825 170 H1010 Q1040 170 1060 150 T1110 170 H1440" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary landing-heartbeat-line" />
        </svg>
        <div className="mx-auto grid min-h-[620px] max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <HeartPulse className="h-4 w-4" aria-hidden="true" /> A clearer place for your health
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Your health information should <span className="text-primary">work together.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Reports, prescriptions, and appointments can end up scattered across portals and paper. Velora brings your health information into one place, so it is easier to review and prepare for care.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/services" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card/70 px-5 font-semibold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                Explore Velora
              </Link>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">Use Velora to organize information and prepare for care conversations.</p>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:justify-self-end">
            <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-2xl" aria-hidden="true" />
            <div className="relative rounded-[1.75rem] border border-border/80 bg-card/95 p-5 shadow-2xl shadow-primary/10 backdrop-blur sm:p-7">
              <div className="flex items-center gap-3 border-b border-border pb-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><HeartPulse className="h-5 w-5" aria-hidden="true" /></span>
                <div><p className="font-semibold text-foreground">Your health, in one place</p><p className="text-sm text-muted-foreground">A simpler way to stay organized</p></div>
              </div>
              <ul className="space-y-3 pt-5">
                {previewItems.map(({ icon: Icon, title, detail }) => (
                  <li key={title} className="flex items-center gap-3 rounded-2xl border border-border/80 bg-background/80 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                    <span className="min-w-0"><span className="block text-sm font-semibold text-foreground">{title}</span><span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span></span>
                    <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-muted/60 px-4 py-3 text-xs text-muted-foreground">
                <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> Designed to help you feel more prepared for your next care conversation.
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="border-y border-border/70 bg-card/50">
        <div className="mx-auto grid max-w-7xl gap-7 px-4 py-9 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div><h2 className="text-sm font-semibold text-foreground">Gather</h2><p className="mt-1 text-sm text-muted-foreground">Keep reports and records together.</p></div>
          <div><h2 className="text-sm font-semibold text-foreground">Understand</h2><p className="mt-1 text-sm text-muted-foreground">Review information in a clearer format.</p></div>
          <div><h2 className="text-sm font-semibold text-foreground">Prepare</h2><p className="mt-1 text-sm text-muted-foreground">Bring your questions to your care team.</p></div>
        </div>
      </section>
    </>
  );
}
