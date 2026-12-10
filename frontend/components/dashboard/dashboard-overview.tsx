"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  FileText,
  HeartPulse,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Upload,
  UserPlus,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import { useDocuments } from "@/hooks/useDocuments";
import { useUpcomingAppointments } from "@/hooks/useUpcomingAppointments";
import { useNotifications } from "@/hooks/useNotifications";
import { generateMedicalSummary } from "@/lib/api/ai";

import type { MedicalDocument } from "@/types/medical-record";

const MedicalVisualization = dynamic(
  () => import("@/components/dashboard/MedicalVisualization").then(module => module.MedicalVisualization),
  {
    ssr: false,
    loading: () => <div role="status" className="min-h-64 animate-pulse rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Loading health visualization…</div>,
  },
);

const QUICK_AI_PROMPTS = [
  "I have knee pain",
  "Explain my blood test",
  "Summarize my report",
  "What should I ask my doctor?",
  "What does this medication do?",
];

export function DashboardOverview() {
  const { user } = useAuth();
  const { data: patientProfile, loading: profileLoading } = usePatientProfile();
  const { data: documents, loading: documentsLoading } = useDocuments();
  const { data: appointments, loading: appointmentsLoading } = useUpcomingAppointments();
  const { data: notifications } = useNotifications();

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  async function handleGenerateSummary() {
    setGeneratingAi(true);
    try {
      const summary = await generateMedicalSummary();
      setAiSummary(summary.summary);
    } catch {
      setAiSummary("Unable to generate medical summary at this time. Velora's local health knowledge base is available.");
    } finally {
      setGeneratingAi(false);
    }
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const displayName = patientProfile?.fullName || user?.full_name || "Patient";
  const firstName = displayName.split(" ")[0];
  const upcomingCount = appointments?.length ?? 0;
  const docsCount = documents?.length ?? 0;
  const unreadNotifs = notifications?.filter((n) => n.status === "unread").length ?? 0;

  return (
    <div className="space-y-6">
      {/* 1. Personalized Greeting & Quick Actions Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-900 via-slate-900 to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-teal-500/20">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300 border border-teal-500/30">
              <HeartPulse className="h-3.5 w-3.5" />
              <span>Active Health Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {getGreeting()}, {firstName}
            </h1>
            <p className="text-sm text-slate-300">
              Your health workspace is ready. Access your clinical records, schedule consultations, and explore grounded AI insights.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/dashboard/appointments/book">
              <Button size="sm" className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold shadow-lg shadow-teal-500/25">
                <Calendar className="mr-2 h-4 w-4" />
                Book Appointment
              </Button>
            </Link>
            <Link href="/dashboard/medical-records/documents">
              <Button size="sm" variant="outline" className="border-slate-700 bg-slate-800/80 text-white hover:bg-slate-700">
                <Upload className="mr-2 h-4 w-4 text-teal-400" />
                Upload Document
              </Button>
            </Link>
          </div>
        </div>

        {/* Ambient Decorative Glow */}
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
      </div>

      {/* 2. Patient Profile Setup Prompt (If clinical profile is unconfigured) */}
      {!profileLoading && !patientProfile && (
        <Card className="border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Complete Your Clinical Profile
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                  Set up your blood type, emergency contact details, and known allergies for seamless care continuity.
                </p>
              </div>
            </div>
            <Link href="/dashboard/profile" className="shrink-0">
              <Button size="sm" className="bg-amber-600 hover:bg-amber-500 text-white font-medium text-xs">
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Setup Profile Now
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* 3. Health Monitoring Overview Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Appointments Card */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Upcoming Visits
            </CardTitle>
            <div className="rounded-lg bg-teal-500/10 p-2 text-teal-600 dark:text-teal-400">
              <Calendar className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {appointmentsLoading ? "—" : upcomingCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {upcomingCount > 0 ? "Scheduled consultations" : "No upcoming visits"}
            </p>
            <Link href="/dashboard/appointments" className="mt-3 inline-flex items-center text-xs font-medium text-primary hover:underline">
              View Appointments <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        {/* Medical Documents Card */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Clinical Documents
            </CardTitle>
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-600 dark:text-cyan-400">
              <FileText className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {documentsLoading ? "—" : docsCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {docsCount > 0 ? "Reports in vault" : "No documents uploaded"}
            </p>
            <Link href="/dashboard/medical-records/documents" className="mt-3 inline-flex items-center text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline">
              Upload Reports <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        {/* Clinical Profile Vitals Card */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Blood Group / Profile
            </CardTitle>
            <div className="rounded-lg bg-rose-500/10 p-2 text-rose-600 dark:text-rose-400">
              <HeartPulse className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {patientProfile?.bloodType || "Not Set"}
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {patientProfile?.allergies?.length ? `Allergies: ${patientProfile.allergies.join(", ")}` : "Emergency details configured"}
            </p>
            <Link href="/dashboard/profile" className="mt-3 inline-flex items-center text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline">
              Update Profile <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        {/* Notifications & Care Alerts */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Unread Alerts
            </CardTitle>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
              <Bell className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {unreadNotifs}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {unreadNotifs > 0 ? "Notifications pending" : "All care alerts read"}
            </p>
            <Link href="/dashboard/notifications" className="mt-3 inline-flex items-center text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline">
              View Alerts <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 4. Central Medical Visualization Component */}
      <MedicalVisualization />

      {/* 5. Velora AI Clinical Assistant Panel with Prompt Chips */}
      <Card className="border-teal-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 text-white shadow-xl">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-teal-500/20 p-2 text-teal-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold">Velora AI Assistant</CardTitle>
                <CardDescription className="text-slate-400 text-xs">
                  Understand your health better with grounded medical insights and document summaries.
                </CardDescription>
              </div>
            </div>
            <Link href="/dashboard/ai">
              <Button size="sm" variant="outline" className="border-teal-500/40 text-teal-300 hover:bg-teal-500/20 text-xs shrink-0">
                Open AI Chat <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Prompt Chips */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quick Inquiries</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_AI_PROMPTS.map((prompt) => (
                <Link
                  key={prompt}
                  href="/dashboard/ai"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 hover:border-teal-400 hover:bg-teal-500/10 transition"
                >
                  <MessageSquare className="h-3 w-3 text-teal-400" />
                  <span>{prompt}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* AI Summary Readout */}
          {aiSummary ? (
            <div className="rounded-xl bg-slate-800/90 p-4 border border-teal-500/30 text-xs text-slate-200 space-y-2">
              <p className="font-semibold text-teal-300 uppercase tracking-wider text-[11px]">AI Health Summary</p>
              <p className="leading-relaxed whitespace-pre-wrap">{aiSummary}</p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-slate-800/60 p-4 border border-slate-700/60">
              <p className="text-xs text-slate-300">
                Generate an intelligent summary of your current clinical records, prescriptions, and reports.
              </p>
              <Button
                size="sm"
                onClick={() => void handleGenerateSummary()}
                disabled={generatingAi}
                className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs shrink-0 shadow-md"
              >
                {generatingAi ? "Analyzing Timeline..." : "Generate AI Summary"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 6. Document Vault & Upcoming Consultations Side-by-Side */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Medical Documents */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-foreground">Recent Medical Documents</CardTitle>
              <CardDescription className="text-xs">Clinical reports, imaging, and lab files</CardDescription>
            </div>
            <Link href="/dashboard/medical-records/documents">
              <Button size="sm" variant="ghost" className="text-xs text-primary">
                View Vault
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {documentsLoading ? (
              <p className="text-xs text-muted-foreground">Loading documents...</p>
            ) : documents && documents.length > 0 ? (
              documents.slice(0, 3).map((doc: MedicalDocument) => (
                <div key={doc.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-semibold text-foreground truncate">{doc.original_filename || `Document #${doc.id}`}</p>
                      <p className="text-[10px] text-muted-foreground">{doc.document_category || "General"} • {doc.created_at ? doc.created_at.slice(0, 10) : ""}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded uppercase">
                    {doc.file_type}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-muted-foreground space-y-2">
                <FileText className="h-8 w-8 mx-auto text-muted-foreground/40" />
                <p>No documents uploaded yet.</p>
                <Link href="/dashboard/medical-records/documents">
                  <Button size="sm" variant="outline" className="text-xs mt-2">
                    Upload Your First Document
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Consultations */}
        <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-foreground">Upcoming Consultations</CardTitle>
              <CardDescription className="text-xs">Scheduled appointments with doctors</CardDescription>
            </div>
            <Link href="/dashboard/appointments/book">
              <Button size="sm" variant="ghost" className="text-xs text-primary">
                + Book New
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointmentsLoading ? (
              <p className="text-xs text-muted-foreground">Loading appointments...</p>
            ) : appointments && appointments.length > 0 ? (
              appointments.slice(0, 3).map((appt) => (
                <div key={appt.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-600 dark:text-cyan-400 shrink-0">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">{appt.title || "Consultation"}</p>
                      <p className="text-[10px] text-muted-foreground">{appt.startsAt} • {appt.doctorName}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5">
                    {appt.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-muted-foreground space-y-2">
                <Calendar className="h-8 w-8 mx-auto text-muted-foreground/40" />
                <p>No upcoming visits scheduled.</p>
                <Link href="/dashboard/appointments/book">
                  <Button size="sm" variant="outline" className="text-xs mt-2">
                    Schedule Doctor Consultation
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
