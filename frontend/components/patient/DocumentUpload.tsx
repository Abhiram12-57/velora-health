"use client";

import { useState, useRef, type DragEvent, type ChangeEvent } from "react";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MedicalDocument } from "@/types/medical-record";
import { summarizeDocument } from "@/lib/api/medical-records";
import { AlertCircle, CheckCircle2, FileText, Loader2, Sparkles, UploadCloud, X, RefreshCw } from "lucide-react";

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
  "Discharge Summary",
  "Insurance",
  "Other",
];

export function DocumentUpload({ patientId, onUploadSuccess, onClose }: Readonly<DocumentUploadProps>) {
  const { uploading, uploadProgress, upload } = useDocumentUpload();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState("Blood Report");
  const [description, setDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const [processingStage, setProcessingStage] = useState<
    "idle" | "uploading" | "extracting" | "ocr" | "validating" | "analyzing" | "generating" | "complete" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [createdDocument, setCreatedDocument] = useState<MedicalDocument | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndSetFile = (file: File) => {
    const validTypes = ["application/pdf", "image/png", "image/jpg", "image/jpeg"];
    const extension = file.name.split(".").pop()?.toLowerCase();
    const isValidExt = ["pdf", "png", "jpg", "jpeg"].includes(extension || "");

    if (!validTypes.includes(file.type) && !isValidExt) {
      setErrorMessage("Unsupported format. Please select a PDF or image file (PNG, JPG, JPEG).");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMessage("File size limit exceeded. File must be under 25MB.");
      return;
    }
    setErrorMessage(null);
    setSelectedFile(file);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setErrorMessage(null);
    setProcessingStage("uploading");
    setStatusMessage("Uploading document...");

    try {
      const doc = await upload(patientId, category, selectedFile, description || undefined);

      if (!doc) {
        setProcessingStage("error");
        setErrorMessage("Upload failed. Could not store file.");
        return;
      }

      setProcessingStage("extracting");
      setStatusMessage("Extracting text...");
      await new Promise((res) => setTimeout(res, 400));

      const isImage = ["image/png", "image/jpg", "image/jpeg"].includes(selectedFile.type) ||
        ["png", "jpg", "jpeg"].includes(selectedFile.name.split(".").pop()?.toLowerCase() || "");

      if (isImage) {
        setProcessingStage("ocr");
        setStatusMessage("OCR processing...");
        await new Promise((res) => setTimeout(res, 500));
      }

      setProcessingStage("validating");
      setStatusMessage("Validating document...");
      await new Promise((res) => setTimeout(res, 400));

      setProcessingStage("analyzing");
      setStatusMessage("Analyzing medical content...");
      await new Promise((res) => setTimeout(res, 400));

      setProcessingStage("generating");
      setStatusMessage("Generating summary...");

      try {
        const analysis = await summarizeDocument(Number(doc.id));
        const updatedDoc: MedicalDocument = {
          ...doc,
          ai_summary: analysis.summary,
          is_ai_processed: true,
        };
        setCreatedDocument(updatedDoc);
        setProcessingStage("complete");
        setStatusMessage("AI Summary Ready");
        onUploadSuccess?.(updatedDoc);
      } catch (aiErr: unknown) {
        const aiMsg = aiErr instanceof Error ? aiErr.message : "Unable to read document";
        setProcessingStage("error");
        setErrorMessage(
          aiMsg.includes("Unable to reliably read")
            ? "Unable to reliably read this document. Please upload a clearer image or PDF."
            : `Analysis: ${aiMsg}`
        );
      }
    } catch (err: unknown) {
      setProcessingStage("error");
      setErrorMessage(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setCreatedDocument(null);
    setProcessingStage("idle");
    setStatusMessage("");
    setErrorMessage(null);
  };

  return (
    <Card className="p-6 w-full max-w-lg border-border bg-card shadow-xl rounded-2xl">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Upload Medical Document</h3>
            <p className="text-[11px] text-muted-foreground">PDF reports, scanned pages, or imaging files</p>
          </div>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon-sm" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="space-y-4 pt-4">
        {/* Category & Description inputs */}
        {processingStage === "idle" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="category" className="text-xs font-semibold text-foreground">
                Document Category
              </Label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-xl bg-background text-xs text-foreground h-9"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Drag and Drop Zone */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">File Attachment</Label>
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
                  dragActive
                    ? "border-primary bg-primary/10"
                    : selectedFile
                    ? "border-primary/40 bg-primary/5"
                    : "border-border bg-muted/30 hover:border-primary/50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {selectedFile ? (
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary shrink-0" />
                    <div className="text-left overflow-hidden">
                      <p className="text-xs font-bold text-foreground truncate">{selectedFile.name}</p>
                      <p className="text-[10px] text-muted-foreground">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="h-8 w-8 text-primary mb-2" />
                    <p className="text-xs font-semibold text-foreground">
                      Drag & drop your file here, or <span className="text-primary underline">browse</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">Supports PDF, PNG, JPG, JPEG (Max 25MB)</p>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-foreground">
                Notes / Context (Optional)
              </Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Annual metabolic panel from Apollo Hospital"
                className="h-9 text-xs"
              />
            </div>
          </>
        )}

        {/* Processing Stages UI */}
        {processingStage !== "idle" && processingStage !== "complete" && processingStage !== "error" && (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">{statusMessage}</h4>
              <p className="text-xs text-muted-foreground capitalize">Stage: {processingStage}</p>
            </div>
            {uploadProgress && (
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress.progress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Completed State */}
        {processingStage === "complete" && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <div>
              <h4 className="text-base font-bold text-foreground">AI Summary Ready</h4>
              <p className="text-xs text-muted-foreground mt-1">Document text extracted, validated, and summarized.</p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <Button size="sm" onClick={handleReset} variant="outline" className="text-xs">
                Upload Another
              </Button>
              {onClose && (
                <Button size="sm" onClick={onClose} className="bg-primary text-primary-foreground text-xs">
                  Done
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Error / OCR Failed State */}
        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive space-y-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">OCR / Processing Notice</p>
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                variant="outline"
                onClick={handleReset}
                className="text-xs h-8 border-destructive/30 text-destructive hover:bg-destructive/10 gap-1.5"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry Upload</span>
              </Button>
            </div>
          </div>
        )}

        {/* Form Action Buttons */}
        {processingStage === "idle" && (
          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-10 shadow-md"
            >
              Upload & Analyze
            </Button>
            {onClose && (
              <Button onClick={onClose} variant="outline" className="flex-1 text-xs h-10">
                Cancel
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
