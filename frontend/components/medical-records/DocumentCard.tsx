"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MedicalSummary, medicalSummaryPlainText } from "@/components/medical-records/MedicalSummary";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MedicalDocument } from "@/types/medical-record";
import { askDocumentQuestion, deleteDocument, getDocumentDownloadUrl, summarizeDocument, updateDocument } from "@/lib/api/medical-records";
import { Check, Copy, Download, Edit3, FileText, HelpCircle, Loader2, MessageSquare, ShieldAlert, Sparkles, Trash2 } from "lucide-react";

interface DocumentCardProps {
  document: MedicalDocument;
  onDeleted?: (documentId: number) => void;
  onUpdated?: (updatedDoc: MedicalDocument) => void;
}

const CATEGORIES = [
  "Blood Report",
  "Lab Report",
  "Prescription",
  "Imaging",
  "Discharge Summary",
  "Insurance",
  "Other",
];

export function DocumentCard({
  document: initialDoc,
  onDeleted,
  onUpdated,
}: Readonly<DocumentCardProps>) {
  const [doc, setDoc] = useState(initialDoc);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Q&A State
  const [qaOpen, setQaOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [loadingQa, setLoadingQa] = useState(false);

  // Edit State
  const [editOpen, setEditOpen] = useState(false);
  const [editCategory, setEditCategory] = useState(doc.document_category || "Other");
  const [editDescription, setEditDescription] = useState(doc.description || "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete State
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Copy State
  const [copied, setCopied] = useState(false);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return "0 KB";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  async function handleGenerateAiSummary() {
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await summarizeDocument(Number(doc.id));
      const updated = {
        ...doc,
        ai_summary: res.summary,
        is_ai_processed: true,
      };
      setDoc(updated);
      onUpdated?.(updated);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : "AI service unavailable.");
    } finally {
      setLoadingAi(false);
    }
  }

  async function handleAskQuestion() {
    if (!question.trim()) return;
    setLoadingQa(true);
    try {
      const res = await askDocumentQuestion(Number(doc.id), question);
      setQaAnswer(res.summary);
    } catch (err: unknown) {
      setQaAnswer(err instanceof Error ? err.message : "Unable to answer question.");
    } finally {
      setLoadingQa(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = await updateDocument(Number(doc.id), {
        document_category: editCategory,
        description: editDescription,
      });
      setDoc(updated);
      onUpdated?.(updated);
      setEditOpen(false);
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : "Failed to update document.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteDocument(Number(doc.id));
      setDeleteOpen(false);
      onDeleted?.(Number(doc.id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete document.");
      setDeleting(false);
    }
  }

  function handleCopySummary() {
    if (!doc.ai_summary) return;
    navigator.clipboard.writeText(medicalSummaryPlainText(doc.ai_summary));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleExportSummary() {
    if (!doc.ai_summary) return;
    const element = document.createElement("a");
    const file = new Blob([`VELORA HEALTH MEDICAL REPORT SUMMARY\nDocument: ${doc.original_filename}\nDate: ${new Date().toLocaleString()}\n\n${medicalSummaryPlainText(doc.ai_summary)}`], {
      type: "text/plain",
    });
    element.href = URL.createObjectURL(file);
    element.download = `Velora_Summary_${doc.original_filename.replace(/\.[^/.]+$/, "")}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition-all rounded-2xl flex flex-col justify-between p-1 group">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 font-bold">
              <FileText className="h-5 w-5" />
            </div>
            <div className="truncate">
              <CardTitle className="text-sm font-bold text-foreground truncate">
                {doc.original_filename || `Document #${doc.id}`}
              </CardTitle>
              <CardDescription className="text-[11px] text-muted-foreground mt-0.5">
                {doc.document_category || "General"} • {formatDate(doc.created_at || doc.upload_date)} • {formatFileSize(doc.file_size)}
              </CardDescription>
            </div>
          </div>

          {/* Quick Actions (Edit, Delete, Badge) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider rounded-md bg-primary/10 text-primary px-2 py-0.5 border border-primary/20">
              {doc.file_type?.toUpperCase() || "PDF"}
            </span>

            {/* Edit Dialog */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg opacity-80 group-hover:opacity-100 transition"
                  title="Edit document details"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-foreground">
                    Edit Document Details
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Update the category or clinical notes for this record.
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Document Category</Label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Description / Clinical Notes</Label>
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="e.g. Annual lipid panel fasting values"
                      className="text-xs"
                    />
                  </div>

                  {editError && <p className="text-xs text-destructive">{editError}</p>}

                  <DialogFooter className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={savingEdit}
                      className="bg-primary text-primary-foreground text-xs"
                    >
                      {savingEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive/70 hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-80 group-hover:opacity-100 transition"
                  title="Delete document"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    Delete Document
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Are you sure you want to permanently delete <strong>{doc.original_filename}</strong>? This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="pt-3 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteOpen(false)}
                    disabled={deleting}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="text-xs gap-1.5"
                  >
                    {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Confirm Delete"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {doc.description && <p className="text-xs text-muted-foreground leading-relaxed">{doc.description}</p>}

        {/* AI Summary Container */}
        {doc.ai_summary ? (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Clinical Summary</span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopySummary}
                  className="h-6 w-6 text-primary hover:bg-primary/10 rounded"
                  title="Copy Summary"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-primary px-2">
                      View Full Analysis
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="grid max-h-[90dvh] w-[calc(100vw-2rem)] max-w-5xl grid-rows-[auto_minmax(0,1fr)] gap-4 overflow-hidden bg-card border-border p-5 sm:max-w-5xl sm:p-6">
                    <DialogHeader>
                      <div className="flex min-w-0 flex-col gap-3 pr-8 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-2 text-primary">
                          <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
                          <DialogTitle className="min-w-0 break-words text-base font-bold leading-6 text-foreground">
                            AI Medical Summary: {doc.original_filename}
                          </DialogTitle>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleExportSummary}
                          className="h-8 shrink-0 gap-1.5 text-xs"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export Text
                        </Button>
                      </div>
                      <DialogDescription className="text-xs text-muted-foreground">
                        Grounded clinical analysis extracted directly from uploaded report text.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
                      <MedicalSummary summary={doc.ai_summary} />
                    </div>

                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-[11px] text-amber-900 dark:text-amber-300 flex items-start gap-2">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <span>
                        <strong>Important Notice:</strong> This summary is generated from the uploaded report and does not constitute a clinical medical diagnosis. Always consult your healthcare provider for clinical decisions.
                      </span>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-3 break-words leading-relaxed [overflow-wrap:anywhere]">
              {medicalSummaryPlainText(doc.ai_summary).replace(/\s+/g, " ")}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={handleGenerateAiSummary}
              disabled={loadingAi}
              className="text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
            >
              {loadingAi ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating Summary...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate AI Summary
                </>
              )}
            </Button>
            {aiError && <p className="text-[10px] text-destructive">{aiError}</p>}
          </div>
        )}

        {/* Action Controls & Document Q&A Button */}
        <div className="flex items-center justify-between border-t border-border pt-3 gap-2">
          <Dialog open={qaOpen} onOpenChange={setQaOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-xs text-primary gap-1.5 h-8">
                <MessageSquare className="h-3.5 w-3.5" />
                Ask About Report
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl bg-card border-border">
              <DialogHeader>
                <div className="flex items-center gap-2 text-primary">
                  <HelpCircle className="h-5 w-5" />
                  <DialogTitle className="text-base font-bold text-foreground">
                    Document Q&A: {doc.original_filename}
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ask document-grounded questions about lab values, medications, or report details.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="e.g. What is my hemoglobin level?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void handleAskQuestion()}
                    className="text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleAskQuestion()}
                    disabled={loadingQa || !question.trim()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs shrink-0"
                  >
                    {loadingQa ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Ask"}
                  </Button>
                </div>

                {qaAnswer && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-xs text-foreground leading-relaxed whitespace-pre-wrap">
                    {qaAnswer}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <a
            href={getDocumentDownloadUrl(Number(doc.id))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
