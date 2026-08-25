"use client";

import { useState } from "react";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MedicalDocument } from "@/types/medical-record";
import { summarizeDocument } from "@/lib/api/medical-records";

interface DocumentUploadProps {
  patientId: number;
  onUploadSuccess?: (document: MedicalDocument, analysisError?: string) => void;
  onClose?: () => void;
}

const DOCUMENT_CATEGORIES = [
  "Blood Report",
  "X-Ray",
  "MRI",
  "CT Scan",
  "Ultrasound",
  "ECG",
  "Prescription",
  "Insurance",
  "Other",
];

export function DocumentUpload({ patientId, onUploadSuccess, onClose }: DocumentUploadProps) {
  const { uploading, uploadProgress, upload } = useDocumentUpload();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState("Other");
  const [description, setDescription] = useState("");
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ["application/pdf", "image/png", "image/jpg", "image/jpeg"];
      if (!validTypes.includes(file.type)) {
        alert("Please select a PDF or image file (PNG, JPG, JPEG)");
        return;
      }
      // Validate file size (25MB max)
      if (file.size > 25 * 1024 * 1024) {
        alert("File size must be less than 25MB");
        return;
      }
      setSelectedFile(file);
    }

    setAnalysisError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert("Please select a file");
      return;
    }

    const document = await upload(patientId, category, selectedFile, description || undefined);

    if (document) {
      try {
        const analysis = await summarizeDocument(Number(document.id));
        onUploadSuccess?.({
          ...document,
          ai_summary: analysis.summary,
          is_ai_processed: true,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "AI provider not configured";
        setAnalysisError(message);
        onUploadSuccess?.(document, message);
      }
      // Reset form
      setSelectedFile(null);
      setCategory("Other");
      setDescription("");
    }
  };

  return (
    <Card className="p-6 w-full max-w-md">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Upload Medical Document</h3>

        <div className="space-y-2">
          <Label htmlFor="category">Document Category</Label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={uploading}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground disabled:opacity-50"
          >
            {DOCUMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="file">Select File</Label>
          <Input
            id="file"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileSelect}
            disabled={uploading}
            className="disabled:opacity-50"
          />
          {selectedFile && (
            <p className="text-sm text-muted-foreground">
              Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description (Optional)</Label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={uploading}
            placeholder="Add any notes about this document..."
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm disabled:opacity-50"
            rows={3}
          />
        </div>

        {uploadProgress && (
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">{uploadProgress.fileName}</div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  uploadProgress.status === "success"
                    ? "bg-green-500"
                    : uploadProgress.status === "error"
                      ? "bg-red-500"
                      : "bg-blue-500"
                }`}
                style={{ width: `${uploadProgress.progress}%` }}
              />
            </div>
            {uploadProgress.status === "error" && uploadProgress.error && (
              <p className="text-sm text-red-500">{uploadProgress.error}</p>
            )}
          </div>
        )}
        {analysisError && (
          <p className="text-sm text-muted-foreground" role="status">
            {analysisError}
          </p>
        )}

        <div className="flex gap-2 pt-2">
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="flex-1"
          >
            {uploading ? "Uploading..." : "Upload"}
          </Button>
          {onClose && (
            <Button onClick={onClose} variant="outline" className="flex-1">
              Cancel
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
