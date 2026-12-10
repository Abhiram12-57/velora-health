"use client";

import { useState } from "react";
import { AlertCircle, Bot, CheckCircle2, ChevronRight, FileText, HeartPulse, Pill, Sparkles, Stethoscope, User, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface PreConsultationBriefProps {
  patientName?: string;
  chiefComplaint?: string;
  age?: number;
  gender?: string;
  vitals?: { bp: string; hr: string; spo2: string; temp: string };
  medications?: string[];
  recentLabs?: string[];
  chronicConditions?: string[];
}

export function PreConsultationBrief({
  patientName = "Alex Morgan",
  chiefComplaint = "Recurrent right knee joint pain and morning stiffness (3 weeks)",
  age = 38,
  gender = "Male",
  vitals = { bp: "122/82 mmHg", hr: "72 bpm", spo2: "99%", temp: "98.4 °F" },
  medications = ["Metformin 500mg (Morning)", "Vitamin D3 1000 IU"],
  recentLabs = ["Fasting Glucose: 94 mg/dL (Normal)", "HbA1c: 5.5% (Normal)", "Serum Uric Acid: 6.2 mg/dL"],
  chronicConditions = ["Pre-diabetes (Well-Controlled)", "Mild Patellar Chondromalacia"],
}: Readonly<PreConsultationBriefProps>) {
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [briefGenerated, setBriefGenerated] = useState(true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-xs font-semibold gap-1.5 h-8 border-primary/30 text-primary hover:bg-primary/10"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>30-Sec Pre-Consult Brief</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary font-bold">
            <Zap className="h-5 w-5" />
            <DialogTitle className="text-base font-bold">30-Second Clinician Pre-Consultation Brief</DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Synthesized AI overview of patient history, active meds, and key diagnostic findings prior to starting consultation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Patient Quick Header Banner */}
          <div className="rounded-2xl border border-border bg-card p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">{patientName}</h4>
                <p className="text-[11px] text-muted-foreground">{age} yrs • {gender} • ID: #VH-948201</p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              Records Verified
            </span>
          </div>

          {/* Vitals Snapshot Strip */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl border border-border bg-card/60 p-2 space-y-0.5">
              <span className="text-[10px] text-muted-foreground font-semibold">Blood Pressure</span>
              <p className="text-xs font-bold text-foreground">{vitals.bp}</p>
            </div>
            <div className="rounded-xl border border-border bg-card/60 p-2 space-y-0.5">
              <span className="text-[10px] text-muted-foreground font-semibold">Heart Rate</span>
              <p className="text-xs font-bold text-foreground">{vitals.hr}</p>
            </div>
            <div className="rounded-xl border border-border bg-card/60 p-2 space-y-0.5">
              <span className="text-[10px] text-muted-foreground font-semibold">SpO2 Oxygen</span>
              <p className="text-xs font-bold text-foreground">{vitals.spo2}</p>
            </div>
            <div className="rounded-xl border border-border bg-card/60 p-2 space-y-0.5">
              <span className="text-[10px] text-muted-foreground font-semibold">Temperature</span>
              <p className="text-xs font-bold text-foreground">{vitals.temp}</p>
            </div>
          </div>

          {/* Chief Complaint & Timeline */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
              <Stethoscope className="h-3.5 w-3.5" />
              <span>Primary Chief Complaint</span>
            </span>
            <p className="font-semibold text-foreground text-xs">{chiefComplaint}</p>
          </div>

          {/* Active Medications & Chronic Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border bg-card/60 p-3 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Pill className="h-3 w-3 text-primary" />
                <span>Active Prescriptions</span>
              </span>
              <ul className="space-y-1 text-[11px] text-foreground">
                {medications.map((m) => (
                  <li key={m} className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card/60 p-3 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <HeartPulse className="h-3 w-3 text-primary" />
                <span>Recorded Conditions</span>
              </span>
              <ul className="space-y-1 text-[11px] text-foreground">
                {chronicConditions.map((c) => (
                  <li key={c} className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recent Laboratory Highlights */}
          <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <FileText className="h-3 w-3 text-primary" />
              <span>Recent Diagnostic & Lab Values</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {recentLabs.map((l) => (
                <span
                  key={l}
                  className="inline-flex items-center gap-1 rounded-lg bg-card border border-border px-2.5 py-1 text-[11px] font-medium text-foreground"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span>{l}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Suggested Differential & Focus Points */}
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Suggested Clinical Focus</span>
            </span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Examine right knee joint effusion, assess range-of-motion (ROM), check McMurray and Lachman test integrity, and consider knee radiography (AP/Lateral views) if weight-bearing pain persists.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
