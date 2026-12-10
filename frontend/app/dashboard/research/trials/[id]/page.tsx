"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import TrialWorkflow from "@/components/research/TrialWorkflow";
import TrialSetupPanel from "@/components/research/TrialSetupPanel";
import TrialOperationsPanel from "@/components/research/TrialOperationsPanel";

type TrialDetail = {
  id: number; trial_id: string; title: string; objectives: string; is_demo: boolean;
  protocols: { id: number; version: string; primary_endpoints: string; approval_status: string; amendment_number: number }[];
  sites: { id: number; site_code: string; facility_name: string; organization: string; city: string; state: string; investigator_name: string; coordinator_name?: string | null; target_participants: number; status: string }[];
  deviations: { id: number; deviation_code: string; category: string; severity: string; status: string; description: string }[];
  ethics_submissions: { id: number; committee_name: string; submission_number: string; submitted_date: string; status: string }[];
  regulatory_submissions: { id: number; ctri_status: string; ndct_compliance_status: string; ctri_registration_number?: string }[];
  adverse_events: { id: number; ae_code: string; term: string; severity: string; is_serious: boolean; status: string }[];
};

type TrialDocument = { id: number; title: string; document_type: string; file_type: string; file_size: number; processing_status: string; ocr_status: string; ai_analysis_status: string; extracted_text?: string | null };

function TrialDocuments({ trialId }: { trialId: number }) {
  const [documents, setDocuments] = useState<TrialDocument[]>([]);
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState("Protocol");
  const [file, setFile] = useState<File | null>(null);
  const [question, setQuestion] = useState<Record<number, string>>({});
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/trials/${trialId}/documents`, { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 403 ? "You do not have access to trial documents." : "Trial documents could not be loaded.");
      setDocuments(await response.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load trial documents."); }
    finally { setLoading(false); }
  }, [trialId]);
  useEffect(() => { void load(); }, [load]);
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!file) return;
    setUploading(true); setError("");
    const form = new FormData(); form.set("title", title); form.set("document_type", documentType); form.set("file", file);
    try {
      const response = await fetch(`/api/trials/${trialId}/documents`, { method: "POST", body: form });
      if (!response.ok) throw new Error(response.status === 403 ? "You cannot upload to this trial." : (await response.json()).detail || "Document upload failed.");
      setTitle(""); setFile(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to upload this document."); }
    finally { setUploading(false); }
  }
  async function ask(documentId: number) {
    setError("");
    try {
      const response = await fetch(`/api/trials/${trialId}/documents/${documentId}/questions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: question[documentId] || "Summarize this protocol." }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.detail || "Document question could not be answered.");
      setAnswers({ ...answers, [documentId]: body.answer });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to answer from this document."); }
  }
  return <section className="space-y-5 rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Trial documents</h2><p className="text-sm text-slate-600">PDF, PNG, JPG, and JPEG uploads are processed with the existing text extraction/OCR pipeline. AI document questions are available only when extraction succeeds.</p>
    {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
    <form onSubmit={upload} className="grid gap-3 md:grid-cols-3"><label className="text-sm">Document title<input required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2" /></label><label className="text-sm">Category<select value={documentType} onChange={e => setDocumentType(e.target.value)} className="mt-1 w-full rounded border p-2">{["Protocol", "Protocol Amendment", "Investigator Brochure", "Ethics Document", "Regulatory Document", "CTRI Document", "NDCT Document", "Participant Information Sheet", "Informed Consent Form", "Safety Report", "AE/SAE Document", "Site Document", "Other Trial Document"].map(value => <option key={value}>{value}</option>)}</select></label><label className="text-sm">File<input required type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e => setFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" /></label><button disabled={uploading} className="rounded bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{uploading ? "Uploading…" : "Upload document"}</button></form>
    {loading ? <p aria-live="polite">Loading trial documents…</p> : documents.length === 0 ? <p className="text-slate-600">No trial documents have been uploaded.</p> : documents.map(doc => <article key={doc.id} className="space-y-3 rounded-lg border p-4"><div><h3 className="font-semibold">{doc.title}</h3><p className="text-sm text-slate-600">{doc.document_type} · Extraction: {doc.processing_status} · OCR/text: {doc.ocr_status} · AI analysis: {doc.ai_analysis_status}</p></div>{doc.processing_status !== "completed" ? <p role="status" className="text-amber-800">Unable to reliably read this document. Please upload a clearer image or PDF.</p> : <><label className="block text-sm">Ask about this document<input value={question[doc.id] || ""} onChange={e => setQuestion({ ...question, [doc.id]: e.target.value })} placeholder="What is the primary endpoint?" className="mt-1 w-full rounded border p-2" /></label><button onClick={() => void ask(doc.id)} className="rounded border px-3 py-2 text-sm">Ask from document</button>{answers[doc.id] && <p className="rounded bg-slate-50 p-3 text-sm" role="status">{answers[doc.id]}</p>}</>}</article>)}
  </section>;
}

export default function TrialWorkspacePage() {
  const params = useParams<{ id: string }>();
  const [trial, setTrial] = useState<TrialDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const loadTrial = useCallback(async () => {
    const response = await fetch(`/api/trials/${params.id}`, { cache: "no-store" });
    if (!response.ok) throw new Error(response.status === 403 ? "You do not have access to this trial." : response.status === 404 ? "Trial not found." : "Trial data could not be loaded.");
    setTrial(await response.json() as TrialDetail);
  }, [params.id]);
  useEffect(() => {
    let active = true;
    loadTrial().catch(err => { if (active) setError(err instanceof Error ? err.message : "Unable to load trial."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadTrial]);
  if (loading) return <main className="p-8" aria-live="polite">Loading trial workspace…</main>;
  if (error) return <main className="p-8"><p role="alert" className="rounded-lg bg-rose-50 p-4 text-rose-800">{error}</p></main>;
  if (!trial) return <main className="p-8">No trial record was returned.</main>;
  return <main className="mx-auto max-w-6xl space-y-7 p-6 md:p-10">
    <header><a className="text-sm text-emerald-800 underline" href="/dashboard/research">← Research dashboard</a><p className="mt-4 font-mono text-sm text-slate-500">{trial.trial_id}</p><h1 className="mt-1 text-3xl font-bold">{trial.title}</h1>{trial.is_demo && <p className="mt-3 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">DEMO DATA</p>}<p className="mt-3 text-slate-700">{trial.objectives}</p></header>
    <TrialSetupPanel trialId={trial.id} initialSites={trial.sites} onRefresh={loadTrial} />
    <div className="grid gap-5 md:grid-cols-2">
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Protocol versions</h2>{trial.protocols.length ? trial.protocols.map(p => <article key={p.id} className="mt-4 border-t pt-3"><p className="font-medium">Version {p.version} · {p.approval_status}</p><p className="text-sm text-slate-600">Primary endpoints: {p.primary_endpoints}</p></article>) : <p className="mt-3 text-slate-600">No protocol versions recorded.</p>}</section>
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Sites</h2>{trial.sites.length ? trial.sites.map(site => <p key={site.id} className="mt-3">{site.site_code} · {site.facility_name} · {site.status}</p>) : <p className="mt-3 text-slate-600">No sites recorded.</p>}</section>
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Ethics tracking</h2>{trial.ethics_submissions.length ? trial.ethics_submissions.map(item => <p key={item.id} className="mt-3">{item.committee_name} · {item.submission_number} · {item.status} (submitted {item.submitted_date})</p>) : <p className="mt-3 text-slate-600">No ethics submissions recorded. No approval is implied.</p>}</section>
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Regulatory tracking</h2>{trial.regulatory_submissions.length ? trial.regulatory_submissions.map(item => <p key={item.id} className="mt-3">CTRI: {item.ctri_status} · NDCT checklist: {item.ndct_compliance_status}{item.ctri_registration_number ? ` · ${item.ctri_registration_number}` : ""}</p>) : <p className="mt-3 text-slate-600">No regulatory records. Status is unknown/not assessed.</p>}</section>
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Protocol deviations</h2>{trial.deviations.length ? trial.deviations.map(item => <p key={item.id} className="mt-3">{item.deviation_code} · {item.category} · {item.status}: {item.description}</p>) : <p className="mt-3 text-slate-600">No deviations recorded.</p>}</section>
      <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Safety reports</h2>{trial.adverse_events.length ? trial.adverse_events.map(item => <p key={item.id} className="mt-3">{item.ae_code} · {item.term} · {item.severity}{item.is_serious ? " · Serious event" : ""} · {item.status}</p>) : <p className="mt-3 text-slate-600">No adverse events recorded.</p>}</section>
    </div>
    <TrialWorkflow trialId={trial.id} initialSites={trial.sites} onRefresh={loadTrial} />
    <TrialDocuments trialId={trial.id} />
    <TrialOperationsPanel trialId={trial.id} sites={trial.sites} deviations={trial.deviations} ethics={trial.ethics_submissions} regulatory={trial.regulatory_submissions} safetyEvents={trial.adverse_events} onRefresh={loadTrial} />
  </main>;
}
