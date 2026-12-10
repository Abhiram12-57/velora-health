"use client";

import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Pill, Plus, ShieldAlert, ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkDrugInteractions, type DrugInteractionResult } from "@/lib/api/ai";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import type { Prescription } from "@/types/patient";

interface DrugInteractionCheckerProps {
  prescriptions?: Prescription[];
}

export function DrugInteractionChecker({ prescriptions = [] }: Readonly<DrugInteractionCheckerProps>) {
  const { data: patientProfile } = usePatientProfile();

  const [medsList, setMedsList] = useState<string[]>([]);
  const [medInput, setMedInput] = useState("");
  const [allergiesList, setAllergiesList] = useState<string[]>([]);
  const [allergyInput, setAllergyInput] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DrugInteractionResult | null>(null);

  // Initialize with prescription meds and patient allergies
  useEffect(() => {
    const rxNames = prescriptions.map((p) => p.medicationName).filter(Boolean);
    if (rxNames.length > 0) {
      setMedsList((prev) => Array.from(new Set([...prev, ...rxNames])));
    }
  }, [prescriptions]);

  useEffect(() => {
    if (patientProfile?.allergies && patientProfile.allergies.length > 0) {
      setAllergiesList((prev) => Array.from(new Set([...prev, ...(patientProfile.allergies ?? [])])));
    }
  }, [patientProfile]);

  function handleAddMed() {
    const trimmed = medInput.trim();
    if (trimmed && !medsList.includes(trimmed)) {
      setMedsList([...medsList, trimmed]);
      setMedInput("");
      setResult(null);
    }
  }

  function handleRemoveMed(index: number) {
    setMedsList(medsList.filter((_, i) => i !== index));
    setResult(null);
  }

  function handleAddAllergy() {
    const trimmed = allergyInput.trim();
    if (trimmed && !allergiesList.includes(trimmed)) {
      setAllergiesList([...allergiesList, trimmed]);
      setAllergyInput("");
      setResult(null);
    }
  }

  function handleRemoveAllergy(index: number) {
    setAllergiesList(allergiesList.filter((_, i) => i !== index));
    setResult(null);
  }

  async function handleRunCheck() {
    if (medsList.length === 0) return;
    setAnalyzing(true);
    try {
      const res = await checkDrugInteractions(medsList, allergiesList);
      setResult(res);
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-card/90 p-5 sm:p-7 space-y-5 shadow-sm backdrop-blur-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">AI Prescription Interaction & Allergy Screener</h3>
            <p className="text-xs text-muted-foreground">Screens multi-drug combinations for dangerous contraindications and allergy conflicts</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          <Sparkles className="h-3 w-3" />
          <span>Pharmacology AI Engine</span>
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Medication Tags Input */}
        <div className="space-y-2.5">
          <Label className="text-xs font-semibold">Active & Candidate Medications</Label>
          <div className="flex gap-2">
            <Input
              value={medInput}
              onChange={(e) => setMedInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddMed())}
              placeholder="e.g. Warfarin, Aspirin, Metformin"
              className="h-9 text-xs"
            />
            <Button type="button" onClick={handleAddMed} variant="outline" size="sm" className="h-9 text-xs gap-1 shrink-0">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          {medsList.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {medsList.map((med, idx) => (
                <span
                  key={med + idx}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 text-xs font-semibold"
                >
                  <Pill className="h-3 w-3" />
                  <span>{med}</span>
                  <button type="button" onClick={() => handleRemoveMed(idx)} className="hover:text-primary/70">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground italic">Add at least 2 medications to check drug-drug interactions.</p>
          )}
        </div>

        {/* Allergy Tags Input */}
        <div className="space-y-2.5">
          <Label className="text-xs font-semibold">Screened Patient Allergies</Label>
          <div className="flex gap-2">
            <Input
              value={allergyInput}
              onChange={(e) => setAllergyInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddAllergy())}
              placeholder="e.g. Penicillin, Sulfa, Aspirin"
              className="h-9 text-xs"
            />
            <Button type="button" onClick={handleAddAllergy} variant="outline" size="sm" className="h-9 text-xs gap-1 shrink-0">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          {allergiesList.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {allergiesList.map((allergy, idx) => (
                <span
                  key={allergy + idx}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-1 text-xs font-semibold"
                >
                  <AlertCircle className="h-3 w-3" />
                  <span>{allergy}</span>
                  <button type="button" onClick={() => handleRemoveAllergy(idx)} className="hover:text-destructive/70">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground italic">No patient allergies recorded.</p>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          onClick={handleRunCheck}
          disabled={analyzing || medsList.length === 0}
          className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold gap-1.5 h-9"
        >
          {analyzing ? (
            "Screening Pharmacology Database..."
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Screen {medsList.length} Medication{medsList.length === 1 ? "" : "s"} for Safety
            </>
          )}
        </Button>
      </div>

      {/* Safety Analysis Result Banner */}
      {result && (
        <div className="space-y-4 pt-3 border-t border-border animate-fadeIn">
          <div
            className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
              result.overall_safety === "HIGH_RISK"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : result.overall_safety === "MODERATE_RISK"
                ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
            }`}
          >
            <div className="flex items-start gap-3">
              {result.overall_safety === "HIGH_RISK" ? (
                <ShieldAlert className="h-6 w-6 shrink-0 mt-0.5" />
              ) : result.overall_safety === "MODERATE_RISK" ? (
                <AlertTriangle className="h-6 w-6 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="h-6 w-6 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="font-bold text-sm">
                  {result.overall_safety === "HIGH_RISK"
                    ? "Critical Interaction or Allergy Risk Detected"
                    : result.overall_safety === "MODERATE_RISK"
                    ? "Moderate Drug Interaction Notice"
                    : "No Significant Interactions or Allergy Conflicts Found"}
                </h4>
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
                  Analyzed {result.medications_analyzed.length} medications across pharmacology interaction rules and {result.allergies_screened.length} patient allergy registries.
                </p>
              </div>
            </div>
          </div>

          {/* List of Flagged Interactions */}
          {result.interactions.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-foreground uppercase tracking-wider">Identified Drug-Drug Interactions</p>
              {result.interactions.map((interaction, idx) => (
                <div key={idx} className="rounded-xl border border-border bg-card p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-foreground text-sm">{interaction.title}</p>
                    <span className="text-[10px] font-bold uppercase bg-destructive/10 text-destructive px-2 py-0.5 rounded-md">
                      {interaction.severity} SEVERITY
                    </span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{interaction.description}</p>
                  <div className="rounded-lg bg-muted/60 p-2 text-[11px] font-medium text-foreground">
                    <strong>Clinical Recommendation:</strong> {interaction.recommendation}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* List of Flagged Allergy Warnings */}
          {result.allergy_warnings.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-foreground uppercase tracking-wider">Allergy Contraindication Warnings</p>
              {result.allergy_warnings.map((warning, idx) => (
                <div key={idx} className="rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-destructive text-sm">{warning.warning}</p>
                    <span className="text-[10px] font-bold uppercase bg-destructive/20 text-destructive px-2 py-0.5 rounded-md">
                      CRITICAL ALLERGY ALERT
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    Conflicting Medication: <strong className="text-foreground">{warning.conflicting_medication}</strong> matching allergen: <strong className="text-destructive">{warning.allergen}</strong>.
                  </p>
                  <p className="text-[11px] text-destructive font-medium">{warning.recommendation}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
            <Info className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>{result.clinical_disclaimer}</span>
          </div>
        </div>
      )}
    </div>
  );
}
