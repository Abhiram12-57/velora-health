"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { getDocumentDownloadUrl } from "@/lib/api/medical-records";
import { medicalSummaryPlainText } from "@/components/medical-records/MedicalSummary";
import type { MedicalDocument } from "@/types/medical-record";

interface DocumentListProps {
  documents: MedicalDocument[];
  onDocumentDeleted?: (documentId: number) => void;
  canDelete?: boolean;
}

export function DocumentList({ documents, onDocumentDeleted, canDelete = false }: DocumentListProps) {
  const { delete: deleteDocument } = useDocumentUpload();
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (documentId: string | number) => {
    if (!confirm("Are you sure you want to delete this document?")) {
      return;
    }

    const id = String(documentId);
    setDeleting(id);
    const success = await deleteDocument(Number(id));

    if (success) {
      onDocumentDeleted?.(Number(id));
    } else {
      alert("Failed to delete document");
    }

    setDeleting(null);
  };

  const handleDownload = (documentId: number, filename: string) => {
    const downloadUrl = getDocumentDownloadUrl(documentId);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No documents uploaded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {documents.map((doc) => (
        <Card key={doc.id} className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-sm truncate">{doc.original_filename}</h4>
                <span className="inline-block px-2 py-1 text-xs bg-muted text-muted-foreground rounded">
                  {doc.document_category}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <p>Size: {formatFileSize(doc.file_size)}</p>
                <p>Uploaded: {formatDate(doc.upload_date)}</p>
                {doc.description && <p className="text-sm mt-2">{doc.description}</p>}
                {doc.ai_summary && (
                  <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-950 rounded text-blue-900 dark:text-blue-100">
                    <p className="font-semibold text-xs">Summary:</p>
                    <p className="text-xs mt-1 whitespace-pre-line break-words [overflow-wrap:anywhere]">
                      {medicalSummaryPlainText(doc.ai_summary)}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2 flex-col whitespace-nowrap">
              <Button
                onClick={() => handleDownload(Number(doc.id), doc.original_filename)}
                variant="outline"
                size="sm"
              >
                Download
              </Button>
              {canDelete && (
                <Button
                  onClick={() => handleDelete(doc.id)}
                  disabled={deleting === String(doc.id)}
                  variant="destructive"
                  size="sm"
                >
                  {deleting === String(doc.id) ? "Deleting..." : "Delete"}
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
