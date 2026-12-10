import Link from "next/link";
import { ArrowRight, FileCheck, FileCode, FileSpreadsheet, FileText, Sparkles, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MedicalDocsSection() {
  const steps = [
    {
      step: "01",
      title: "Multi-Format Upload",
      desc: "Drag and drop standard PDFs, scanned document pages, or image reports (PNG, JPG, JPEG).",
    },
    {
      step: "02",
      title: "RapidOCR Extraction",
      desc: "High-accuracy image preprocessing and text extraction preserving exact numbers, decimals, and lab units.",
    },
    {
      step: "03",
      title: "Text Plausibility Validation",
      desc: "Strict validation ensuring extracted content is clinically readable before passing to analysis.",
    },
    {
      step: "04",
      title: "AI Analysis & Q&A",
      desc: "Receive structured clinical summaries and ask targeted questions directly about your report values.",
    },
  ];

  return (
    <section className="py-20 sm:py-28 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Advanced Document Vault</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Next-Generation Medical Document Processing & OCR
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Eliminate loose paper reports and blurry scans. Our automated pipeline extracts laboratory numbers with zero hallucination.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div
              key={s.step}
              className="rounded-3xl border border-border bg-card/80 backdrop-blur-sm p-6 space-y-4 hover:border-primary/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-primary/40">{s.step}</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-sm font-bold text-foreground">{s.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Action Banner */}
        <div className="mt-12 rounded-3xl border border-primary/20 bg-gradient-to-r from-teal-950/30 via-slate-900/40 to-slate-950/30 p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-base font-bold text-foreground">Have lab reports or prescriptions ready?</h4>
            <p className="text-xs text-muted-foreground">Upload your files to generate structured patient insights in seconds.</p>
          </div>
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-md shrink-0">
            <Link href="/dashboard/medical-records/documents" className="flex items-center gap-2">
              <UploadCloud className="h-4 w-4" />
              <span>Go to Document Vault</span>
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
