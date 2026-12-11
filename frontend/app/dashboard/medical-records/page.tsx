"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { DiagnosisCard, EmptyState, LabResultCard, MedicalRecordCard, MedicalRecordFilters, MedicationCard } from "@/components/medical-records";
import { useDiagnoses } from "@/hooks/useDiagnoses";
import { useLabResults } from "@/hooks/useLabResults";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { useMedications } from "@/hooks/useMedications";
import { useAuth } from "@/hooks/useAuth";
import type { MedicalRecord as SharedMedicalRecord, MedicalRecordFilter } from "@/types/medical-record";
import { Upload } from "lucide-react";

const initialFilters: MedicalRecordFilter = {
  searchTerm: "",
  category: "all",
  status: "all",
};

export default function MedicalRecordsPage() {
  const { user } = useAuth();
  const { data: records, loading: recordsLoading, error: recordsError } = useMedicalRecords();
  const { data: diagnoses, loading: diagnosesLoading, error: diagnosesError } = useDiagnoses();
  const { data: medications, loading: medicationsLoading, error: medicationsError } = useMedications();
  const { data: labResults, loading: labResultsLoading, error: labResultsError } = useLabResults();
  const [filters, setFilters] = useState(initialFilters);

  const sharedRecords = records as SharedMedicalRecord[];

  const filteredRecords = useMemo(() => {
    const term = filters.searchTerm.toLowerCase();
    return sharedRecords.filter((record) => {
      const matchesSearch = term.length === 0 || record.title.toLowerCase().includes(term) || record.summary.toLowerCase().includes(term);
      const matchesCategory = filters.category === "all" || record.category === filters.category;
      const matchesStatus = filters.status === "all" || record.status === filters.status;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [filters, sharedRecords]);

  const hasError = Boolean(recordsError || diagnosesError || medicationsError || labResultsError);

  return (
    <DashboardShell
      title="Health records"
      subtitle="Review records, lab results, diagnoses, and medications saved to your account."
      actions={user?.role === "PATIENT" ? (
        <Button asChild className="gap-2">
          <Link href="/dashboard/medical-records/documents?upload=true">
            <Upload className="h-4 w-4" />
            Upload report
          </Link>
        </Button>
      ) : null}
    >
      <MedicalRecordFilters value={filters} onChange={setFilters} />
      {hasError ? (
        <EmptyState title="Unable to load medical records" description={recordsError ?? diagnosesError ?? medicationsError ?? labResultsError ?? "An error occurred."} />
      ) : recordsLoading || diagnosesLoading || medicationsLoading || labResultsLoading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading medical records…
        </div>
      ) : filteredRecords.length === 0 && diagnoses.length === 0 && medications.length === 0 && labResults.length === 0 ? (
        <EmptyState title="No medical records yet" description="Medical records will appear here once available." />
      ) : (
        <div className="grid gap-6">
          <section aria-labelledby="records-heading">
            <h2 id="records-heading" className="mb-3 text-lg font-semibold text-foreground">Records</h2>
            {filteredRecords.length === 0 ? (
              <EmptyState title="No matching records" description="Try changing the filters to see more records." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredRecords.map((record) => (
                  <MedicalRecordCard key={record.id} record={record} />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="diagnoses-heading">
            <h2 id="diagnoses-heading" className="mb-3 text-lg font-semibold text-foreground">Diagnoses</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {diagnoses.map((diagnosis) => (
                <DiagnosisCard key={diagnosis.id} diagnosis={diagnosis} />
              ))}
            </div>
          </section>

          <section aria-labelledby="medications-heading">
            <h2 id="medications-heading" className="mb-3 text-lg font-semibold text-foreground">Medications</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {medications.map((medication) => (
                <MedicationCard key={medication.id} medication={medication} />
              ))}
            </div>
          </section>

          <section aria-labelledby="lab-results-heading">
            <h2 id="lab-results-heading" className="mb-3 text-lg font-semibold text-foreground">Lab Results</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {labResults.map((result) => (
                <LabResultCard key={result.id} result={result} />
              ))}
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
