"use client";

import { useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/patient/EmptyState";
import { MedicalRecordCard } from "@/components/patient/MedicalRecordCard";
import { DocumentUpload } from "@/components/patient/DocumentUpload";
import { DocumentList } from "@/components/patient/DocumentList";
import { useMedicalRecords } from "@/hooks/useMedicalRecords";
import { useDocuments } from "@/hooks/useDocuments";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import type { MedicalDocument } from "@/types/medical-record";

export default function MedicalRecordsPage() {
  const { user } = useAuth();
  const { data: records, loading: recordsLoading, error: recordsError } = useMedicalRecords();
  const { data: documents, loading: docsLoading, error: docsError } = useDocuments();
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [newDocuments, setNewDocuments] = useState<MedicalDocument[]>([]);
  const [deletedDocumentIds, setDeletedDocumentIds] = useState<number[]>([]);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
  const visibleDocuments = useMemo(() => {
    const loadedDocumentIds = new Set(documents.map((document) => Number(document.id)));
    return [
      ...newDocuments.filter((document) => !loadedDocumentIds.has(Number(document.id))),
      ...documents,
    ].filter((document) => !deletedDocumentIds.includes(Number(document.id)));
  }, [deletedDocumentIds, documents, newDocuments]);

  const handleUploadSuccess = (document: MedicalDocument, analysisError?: string) => {
    setNewDocuments((current) => [document, ...current]);
    setAnalysisMessage(analysisError ?? null);
    setShowUploadDialog(false);
  };

  const handleDocumentDeleted = (documentId: string | number) => {
    setDeletedDocumentIds((current) => [...current, Number(documentId)]);
  };

  const isPatient = user?.role === "PATIENT";
  const patientId = user?.patient_profile?.id;
  const canUpload = isPatient && !!patientId;

  return (
    <DashboardShell title="Medical Records" subtitle="View and manage your medical records and documents.">
      <div className="space-y-6">
        {/* Documents Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Uploaded Documents</h3>
            {canUpload && (
              <Button
                onClick={() => setShowUploadDialog(!showUploadDialog)}
                variant={showUploadDialog ? "outline" : "default"}
              >
                {showUploadDialog ? "Cancel" : "Upload Document"}
              </Button>
            )}
          </div>

          {showUploadDialog && canUpload && patientId && (
            <div className="mb-4">
              <DocumentUpload
                patientId={patientId}
                onUploadSuccess={handleUploadSuccess}
                onClose={() => setShowUploadDialog(false)}
              />
            </div>
          )}
          {analysisMessage && (
            <p className="rounded-md border border-muted p-3 text-sm text-muted-foreground" role="status">
              {analysisMessage}
            </p>
          )}

          {docsLoading ? (
            <div
              className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground"
              role="status"
            >
              Loading documents…
            </div>
          ) : docsError ? (
            <EmptyState title="Unable to load documents" description={docsError} />
          ) : (
            <DocumentList
              documents={visibleDocuments}
              onDocumentDeleted={handleDocumentDeleted}
              canDelete={canUpload}
            />
          )}
        </div>

        {/* Medical Records Section */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Medical Records</h3>
          {recordsLoading ? (
            <div
              className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground"
              role="status"
            >
              Loading medical records…
            </div>
          ) : recordsError ? (
            <EmptyState title="Unable to load medical records" description={recordsError} />
          ) : records.length === 0 ? (
            <EmptyState
              title="No medical records yet"
              description="Medical records will appear here once available."
            />
          ) : (
            <div className="grid gap-4">
              {records.map((record) => (
                <MedicalRecordCard key={record.id} record={record} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
