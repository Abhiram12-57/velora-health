"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DocumentCard, EmptyState } from "@/components/medical-records";
import { DocumentUpload } from "@/components/patient/DocumentUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useDocuments } from "@/hooks/useDocuments";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import type { MedicalDocument } from "@/types/medical-record";
import { FileCheck2, FileText, Filter, Plus, Search, Sparkles, Upload, X } from "lucide-react";

const FILTER_CATEGORIES = [
  "All",
  "Blood Report",
  "Lab Report",
  "Prescription",
  "Imaging",
  "Discharge Summary",
  "Other",
];

export default function DocumentsPage() {
  const { user } = useAuth();
  const { data: patientProfile, loading: patientProfileLoading } = usePatientProfile();
  const { data, loading, error, reload } = useDocuments();
  const [showUpload, setShowUpload] = useState(false);

  const effectivePatientId = patientProfile ? Number(patientProfile.id) : null;
  const canUploadPersonalDocument =
    user?.role === "PATIENT" &&
    effectivePatientId !== null &&
    Number.isInteger(effectivePatientId) &&
    effectivePatientId > 0;

  useEffect(() => {
    if (canUploadPersonalDocument && new URLSearchParams(window.location.search).get("upload") === "true") {
      setShowUpload(true);
    }
  }, [canUploadPersonalDocument]);

  // Local state for instant deletion & edit updates
  const [localDocs, setLocalDocs] = useState<MedicalDocument[] | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const docsList = localDocs ?? data;

  // Filtered documents based on search and category
  const filteredDocs = useMemo(() => {
    return docsList.filter((doc) => {
      const matchesCategory =
        selectedCategory === "All" ||
        doc.document_category?.toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        doc.original_filename?.toLowerCase().includes(q) ||
        doc.description?.toLowerCase().includes(q) ||
        doc.document_category?.toLowerCase().includes(q) ||
        doc.ai_summary?.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [docsList, searchQuery, selectedCategory]);

  const aiProcessedCount = useMemo(() => {
    return docsList.filter((d) => d.is_ai_processed || d.ai_summary).length;
  }, [docsList]);

  function handleDocumentDeleted(deletedId: number) {
    setLocalDocs((prev) => (prev ?? data).filter((d) => Number(d.id) !== deletedId));
  }

  function handleDocumentUpdated(updated: MedicalDocument) {
    setLocalDocs((prev) =>
      (prev ?? data).map((d) => (Number(d.id) === Number(updated.id) ? updated : d))
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Main Upload CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Medical Document Vault</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Encrypted repository for your clinical PDF lab tests, prescriptions, and medical imaging.
          </p>
        </div>
        {canUploadPersonalDocument && (
          <Button
            onClick={() => setShowUpload((prev) => !prev)}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs gap-1.5 h-9 shrink-0 shadow-sm"
          >
            {showUpload ? <X className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {showUpload ? "Cancel Upload" : "Upload Document"}
          </Button>
        )}
      </div>

      {user?.role === "ADMIN" && (
        <p role="status" className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          You are signed in with an administrator account, so this personal patient vault cannot attach a report to your account. Sign in with a patient account to upload your own report. The admin area does not yet include a patient-selecting upload flow.
        </p>
      )}
      {user?.role === "PATIENT" && !patientProfileLoading && !patientProfile && (
        <div role="status" className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Complete your patient profile before uploading a report. This keeps the file attached to the correct patient record.</p>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/dashboard/profile">Complete profile</Link>
          </Button>
        </div>
      )}

      {/* Summary Stat Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-3.5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground font-medium">Total Documents</p>
            <p className="text-base font-bold text-foreground">{docsList.length}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-3.5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground font-medium">AI Summarized</p>
            <p className="text-base font-bold text-foreground">{aiProcessedCount}</p>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-3.5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground font-medium">RapidOCR Status</p>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Active & Ready</p>
          </div>
        </div>
      </div>

      {/* Upload Modal Drawer */}
      {showUpload && canUploadPersonalDocument && (
        <div className="flex justify-center rounded-3xl border border-primary/30 bg-card p-6 shadow-xl backdrop-blur-md">
          <DocumentUpload
            patientId={effectivePatientId!}
            onUploadSuccess={() => {
              setShowUpload(false);
              setLocalDocs(null);
              if (reload) void reload();
            }}
            onClose={() => setShowUpload(false)}
          />
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents or findings..."
              className="pl-8 text-xs h-9 bg-card border-border"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {FILTER_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition shrink-0 ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs text-muted-foreground" role="status">
          Loading your medical documents...
        </div>
      ) : error ? (
        <EmptyState title="Unable to load documents" description={error} />
      ) : docsList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-12 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-foreground text-base">No documents uploaded yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Upload your clinical reports, prescriptions, or imaging scans for instant AI-assisted medical summaries.
          </p>
          <Button
            onClick={() => setShowUpload(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs gap-2 mt-2"
          >
            <Upload className="h-4 w-4" />
            Upload Your First Document
          </Button>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/60 p-8 text-center text-xs text-muted-foreground space-y-2">
          <p>No documents match your filter criteria.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
            }}
            className="text-xs h-7"
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredDocs.map((document) => (
            <DocumentCard
              key={document.id}
              document={document}
              onDeleted={handleDocumentDeleted}
              onUpdated={handleDocumentUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
}
