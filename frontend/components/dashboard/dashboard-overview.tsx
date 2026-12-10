"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, FileText, MessageCircle, UploadCloud, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import { useDocuments } from "@/hooks/useDocuments";
import { useUpcomingAppointments } from "@/hooks/useUpcomingAppointments";

export function DashboardOverview() {
  const { user } = useAuth();
  const { data: patientProfile, loading: profileLoading } = usePatientProfile();
  const { data: documents, loading: documentsLoading } = useDocuments();
  const { data: appointments, loading: appointmentsLoading } = useUpcomingAppointments();

  const firstName = (patientProfile?.fullName || user?.full_name || "there").trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const isPatient = user?.role === "PATIENT";

  const quickActions = [
    { href: "/dashboard/ai", title: "Ask a health question", text: "Get a clear, grounded explanation.", icon: MessageCircle },
    { href: "/dashboard/medical-records/documents", title: "Add a health record", text: "Keep reports and documents together.", icon: UploadCloud },
    { href: "/dashboard/appointments", title: "View appointments", text: "See upcoming care and next steps.", icon: CalendarDays },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7">
      <section className="rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your health workspace</p>
        <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{greeting}, {firstName}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Keep your health information together and get ready for your next care conversation.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="rounded-xl">
            <Link href="/dashboard/ai"><MessageCircle className="mr-2 h-4 w-4"/>Ask Velora</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/dashboard/medical-records/documents"><UploadCloud className="mr-2 h-4 w-4"/>Add a report</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="quick-actions-title">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div><h3 id="quick-actions-title" className="text-base font-semibold">What would you like to do?</h3><p className="mt-1 text-sm text-muted-foreground">Start with the task you came here for.</p></div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {quickActions.map(({ href, title, text, icon: Icon }) => (
            <Link key={href} href={href} className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-primary/[0.03]">
                <CardContent className="flex h-full items-start gap-4 p-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5"/></span>
                  <span className="min-w-0"><span className="flex items-center gap-2 font-semibold">{title}<ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1"/></span><span className="mt-1 block text-sm text-muted-foreground">{text}</span></span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="care-summary-title">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div><h3 id="care-summary-title" className="text-base font-semibold">Care at a glance</h3><p className="mt-1 text-sm text-muted-foreground">A compact view of what you have saved.</p></div>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/dashboard/health-map">Explore the health map<ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryCard icon={FileText} label="Health records" value={documentsLoading ? "—" : String(documents?.length ?? 0)} detail="Reports and documents" href="/dashboard/medical-records"/>
          <SummaryCard icon={CalendarDays} label="Upcoming visits" value={appointmentsLoading ? "—" : String(appointments?.length ?? 0)} detail="Scheduled appointments" href="/dashboard/appointments"/>
          {isPatient ? (
            <SummaryCard icon={UserRound} label="Health profile" value={profileLoading ? "—" : patientProfile ? "Ready" : "Finish setup"} detail="Your personal details" href="/dashboard/profile"/>
          ) : (
            <SummaryCard icon={FileText} label="Health map" value="Explore" detail="Learn about body systems" href="/dashboard/health-map"/>
          )}
        </div>
        <Button asChild variant="ghost" size="sm" className="mt-3 sm:hidden"><Link href="/dashboard/health-map">Explore the health map<ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
      </section>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, detail, href }: { icon: typeof FileText; label: string; value: string; detail: string; href: string }) {
  return (
    <Card><CardContent className="flex items-center justify-between gap-4 p-4">
      <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Icon className="h-5 w-5"/></span><span className="min-w-0"><span className="block text-xs text-muted-foreground">{label}</span><span className="mt-0.5 block truncate text-lg font-semibold">{value}</span><span className="block truncate text-xs text-muted-foreground">{detail}</span></span></div>
      <Link href={href} aria-label={`Open ${label}`} className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-primary"><ArrowRight className="h-4 w-4"/></Link>
    </CardContent></Card>
  );
}
