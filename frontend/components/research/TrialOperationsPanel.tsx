"use client";

import { FormEvent, useEffect, useState } from "react";
import { ctmsRequest, type TrialParticipant, type TrialSite } from "./ctms-client";

type Submission = { id: number; committee_name: string; submission_number: string; submitted_date: string; status: string };
type Regulatory = { id: number; ctri_registration_number?: string | null; ctri_status: string; ndct_compliance_status: string };
type Deviation = { id: number; deviation_code: string; category: string; severity: string; status: string; description: string };
type SafetyEvent = { id: number; ae_code: string; term: string; is_serious: boolean; severity: string; status: string };
type Props = {
  trialId: number;
  sites: TrialSite[];
  deviations: Deviation[];
  ethics: Submission[];
  regulatory: Regulatory[];
  safetyEvents: SafetyEvent[];
  onRefresh: () => Promise<void>;
};

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const submitClass = "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

export default function TrialOperationsPanel({ trialId, sites, deviations, ethics, regulatory, safetyEvents, onRefresh }: Props) {
  const [participants, setParticipants] = useState<TrialParticipant[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<{ message: string; provider: string; source: string } | null>(null);
  const [deviation, setDeviation] = useState({ deviation_code: "", category: "", severity: "Minor", description: "", identified_date: "", site_id: "", participant_id: "", corrective_action: "", preventive_action: "" });
  const [ethicsForm, setEthicsForm] = useState({ committee_name: "", submission_number: "", submitted_date: "", status: "Draft", approval_number: "", approval_date: "", valid_until: "", review_comments: "" });
  const [regForm, setRegForm] = useState({ ctri_registration_number: "", ctri_status: "Not applied", submission_date: "", registration_date: "", ndct_compliance_status: "Not assessed", ndct_checklist_summary: "", annual_report_due_date: "", regulatory_notes: "" });
  const [aeForm, setAeForm] = useState({ participant_id: "", ae_code: "", term: "", is_serious: false, seriousness_criteria: "", severity: "Mild", onset_date: "", resolution_date: "", suspected_intervention: "", causality_assessment: "Possible", outcome: "Recovering", action_taken_with_study_drug: "Dose Not Changed", reported_to_ethics: true, reported_to_cdsco: false });

  useEffect(() => {
    let mounted = true;
    ctmsRequest<TrialParticipant[]>(`/api/trials/${trialId}/participants`).then(rows => { if (mounted) setParticipants(rows); })
      .catch(reason => { if (mounted) setError(reason instanceof Error ? reason.message : "Trial participants could not be loaded."); });
    return () => { mounted = false; };
  }, [trialId, sites]);

  async function createRecord(key: string, path: string, payload: unknown, reset: () => void) {
    setBusy(key); setError(""); setSuccess("");
    try {
      await ctmsRequest(path, { method: "POST", body: JSON.stringify(payload) });
      reset();
      await onRefresh();
      setSuccess("Record saved to this trial.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The record could not be saved.");
    } finally { setBusy(""); }
  }

  function submitDeviation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void createRecord("deviation", `/api/trials/${trialId}/deviations`, {
      ...deviation, site_id: deviation.site_id ? Number(deviation.site_id) : null,
      participant_id: deviation.participant_id ? Number(deviation.participant_id) : null,
      corrective_action: deviation.corrective_action || null, preventive_action: deviation.preventive_action || null,
    }, () => setDeviation({ deviation_code: "", category: "", severity: "Minor", description: "", identified_date: "", site_id: "", participant_id: "", corrective_action: "", preventive_action: "" }));
  }

  function submitEthics(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void createRecord("ethics", `/api/trials/${trialId}/ethics-submissions`, {
      ...ethicsForm, approval_number: ethicsForm.approval_number || null, approval_date: ethicsForm.approval_date || null,
      valid_until: ethicsForm.valid_until || null, review_comments: ethicsForm.review_comments || null,
    }, () => setEthicsForm({ committee_name: "", submission_number: "", submitted_date: "", status: "Draft", approval_number: "", approval_date: "", valid_until: "", review_comments: "" }));
  }

  function submitRegulatory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void createRecord("regulatory", `/api/trials/${trialId}/regulatory-submissions`, {
      ...regForm, ctri_registration_number: regForm.ctri_registration_number || null,
      submission_date: regForm.submission_date || null, registration_date: regForm.registration_date || null,
      annual_report_due_date: regForm.annual_report_due_date || null,
      ndct_checklist_summary: regForm.ndct_checklist_summary || null, regulatory_notes: regForm.regulatory_notes || null,
    }, () => setRegForm({ ctri_registration_number: "", ctri_status: "Not applied", submission_date: "", registration_date: "", ndct_compliance_status: "Not assessed", ndct_checklist_summary: "", annual_report_due_date: "", regulatory_notes: "" }));
  }

  function submitSafety(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void createRecord("safety", `/api/trials/${trialId}/adverse-events`, {
      ...aeForm, participant_id: Number(aeForm.participant_id),
      seriousness_criteria: aeForm.seriousness_criteria || null,
      resolution_date: aeForm.resolution_date || null,
    }, () => setAeForm({ participant_id: "", ae_code: "", term: "", is_serious: false, seriousness_criteria: "", severity: "Mild", onset_date: "", resolution_date: "", suspected_intervention: "", causality_assessment: "Possible", outcome: "Recovering", action_taken_with_study_drug: "Dose Not Changed", reported_to_ethics: true, reported_to_cdsco: false }));
  }

  async function askResearchAI(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("research-ai"); setError(""); setSuccess(""); setAnswer(null);
    try {
      const result = await ctmsRequest<{ message: string; provider: string; source: string }>("/api/trials/research-ai", {
        method: "POST", body: JSON.stringify({ trial_id: trialId, question }),
      });
      setAnswer(result); setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Research AI could not answer this question.");
    } finally { setBusy(""); }
  }

  const statusOptions = ["Draft", "Submitted", "Under Review", "Modification Required", "Approved", "Rejected", "Expired"];

  return <section className="space-y-6 rounded-xl border bg-white p-5">
    <header><h2 className="text-xl font-semibold text-slate-900">Compliance, safety, and research AI</h2><p className="mt-1 text-sm text-slate-600">Records submitted here are saved against this trial. Regulatory tracking does not submit data to external registries.</p></header>
    {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={submitDeviation} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Log protocol deviation</h3>
        <label className="block text-sm">Deviation code<input required className={inputClass} value={deviation.deviation_code} onChange={e => setDeviation({ ...deviation, deviation_code: e.target.value })} /></label>
        <label className="block text-sm">Category<input required className={inputClass} value={deviation.category} onChange={e => setDeviation({ ...deviation, category: e.target.value })} /></label>
        <label className="block text-sm">Severity<input required className={inputClass} value={deviation.severity} onChange={e => setDeviation({ ...deviation, severity: e.target.value })} /></label>
        <label className="block text-sm">Description<textarea required className={inputClass} value={deviation.description} onChange={e => setDeviation({ ...deviation, description: e.target.value })} /></label>
        <label className="block text-sm">Identified date<input required type="date" className={inputClass} value={deviation.identified_date} onChange={e => setDeviation({ ...deviation, identified_date: e.target.value })} /></label>
        <label className="block text-sm">Site (optional)<select className={inputClass} value={deviation.site_id} onChange={e => setDeviation({ ...deviation, site_id: e.target.value })}><option value="">No site</option>{sites.map(item => <option key={item.id} value={item.id}>{item.site_code} · {item.facility_name}</option>)}</select></label>
        <label className="block text-sm">Participant (optional)<select className={inputClass} value={deviation.participant_id} onChange={e => setDeviation({ ...deviation, participant_id: e.target.value })}><option value="">No participant</option>{participants.map(item => <option key={item.id} value={item.id}>{item.subject_id}</option>)}</select></label>
        <label className="block text-sm">Corrective action (optional)<textarea className={inputClass} value={deviation.corrective_action} onChange={e => setDeviation({ ...deviation, corrective_action: e.target.value })} /></label>
        <label className="block text-sm">Preventive action (optional)<textarea className={inputClass} value={deviation.preventive_action} onChange={e => setDeviation({ ...deviation, preventive_action: e.target.value })} /></label>
        <button className={submitClass} disabled={busy !== ""}>{busy === "deviation" ? "Saving…" : "Create deviation"}</button>
      </form>

      <form onSubmit={submitEthics} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Record ethics submission</h3>
        <label className="block text-sm">Committee name<input required className={inputClass} value={ethicsForm.committee_name} onChange={e => setEthicsForm({ ...ethicsForm, committee_name: e.target.value })} /></label>
        <label className="block text-sm">Submission number<input required className={inputClass} value={ethicsForm.submission_number} onChange={e => setEthicsForm({ ...ethicsForm, submission_number: e.target.value })} /></label>
        <label className="block text-sm">Submitted date<input required type="date" className={inputClass} value={ethicsForm.submitted_date} onChange={e => setEthicsForm({ ...ethicsForm, submitted_date: e.target.value })} /></label>
        <label className="block text-sm">Current status<select className={inputClass} value={ethicsForm.status} onChange={e => setEthicsForm({ ...ethicsForm, status: e.target.value })}>{statusOptions.map(value => <option key={value}>{value}</option>)}</select></label>
        {(["approval_number", "approval_date", "valid_until", "review_comments"] as const).map(key => <label key={key} className="block text-sm">{key.replaceAll("_", " ")} (optional)<input type={key.includes("date") || key === "valid_until" ? "date" : "text"} className={inputClass} value={ethicsForm[key]} onChange={e => setEthicsForm({ ...ethicsForm, [key]: e.target.value })} /></label>)}
        <button className={submitClass} disabled={busy !== ""}>{busy === "ethics" ? "Saving…" : "Record ethics submission"}</button>
      </form>

      <form onSubmit={submitRegulatory} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Record regulatory tracking</h3>
        <label className="block text-sm">CTRI status<select className={inputClass} value={regForm.ctri_status} onChange={e => setRegForm({ ...regForm, ctri_status: e.target.value })}>{["Not Submitted", "Not applied", "Submitted", "Pending Verification", "Registered", "Rejected"].map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="block text-sm">CTRI registration number (if recorded)<input className={inputClass} value={regForm.ctri_registration_number} onChange={e => setRegForm({ ...regForm, ctri_registration_number: e.target.value })} /></label>
        {(["submission_date", "registration_date", "annual_report_due_date"] as const).map(key => <label key={key} className="block text-sm">{key.replaceAll("_", " ")} (optional)<input type="date" className={inputClass} value={regForm[key]} onChange={e => setRegForm({ ...regForm, [key]: e.target.value })} /></label>)}
        <label className="block text-sm">NDCT tracking status<select className={inputClass} value={regForm.ndct_compliance_status} onChange={e => setRegForm({ ...regForm, ndct_compliance_status: e.target.value })}>{["Not assessed", "Not Started", "In Progress", "Submitted", "Verified", "Not Applicable"].map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="block text-sm">Checklist summary (optional)<textarea className={inputClass} value={regForm.ndct_checklist_summary} onChange={e => setRegForm({ ...regForm, ndct_checklist_summary: e.target.value })} /></label>
        <label className="block text-sm">Regulatory notes (optional)<textarea className={inputClass} value={regForm.regulatory_notes} onChange={e => setRegForm({ ...regForm, regulatory_notes: e.target.value })} /></label>
        <button className={submitClass} disabled={busy !== ""}>{busy === "regulatory" ? "Saving…" : "Save regulatory record"}</button>
      </form>

      <form onSubmit={submitSafety} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Report adverse event / SAE</h3>
        <label className="block text-sm">Participant<select required className={inputClass} value={aeForm.participant_id} onChange={e => setAeForm({ ...aeForm, participant_id: e.target.value })}><option value="">Select participant</option>{participants.map(item => <option key={item.id} value={item.id}>{item.subject_id}</option>)}</select></label>
        <label className="block text-sm">Event code<input required className={inputClass} value={aeForm.ae_code} onChange={e => setAeForm({ ...aeForm, ae_code: e.target.value })} /></label>
        <label className="block text-sm">Event term<input required className={inputClass} value={aeForm.term} onChange={e => setAeForm({ ...aeForm, term: e.target.value })} /></label>
        <label className="block text-sm">Onset date<input required type="date" className={inputClass} value={aeForm.onset_date} onChange={e => setAeForm({ ...aeForm, onset_date: e.target.value })} /></label>
        <label className="block text-sm">Suspected intervention<input required className={inputClass} value={aeForm.suspected_intervention} onChange={e => setAeForm({ ...aeForm, suspected_intervention: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={aeForm.is_serious} onChange={e => setAeForm({ ...aeForm, is_serious: e.target.checked })} />Serious adverse event</label>
        {aeForm.is_serious && <label className="block text-sm">Seriousness criteria<input required className={inputClass} value={aeForm.seriousness_criteria} onChange={e => setAeForm({ ...aeForm, seriousness_criteria: e.target.value })} /></label>}
        {(["severity", "causality_assessment", "outcome", "action_taken_with_study_drug"] as const).map(key => <label key={key} className="block text-sm">{key.replaceAll("_", " ")}<input required className={inputClass} value={aeForm[key]} onChange={e => setAeForm({ ...aeForm, [key]: e.target.value })} /></label>)}
        <label className="block text-sm">Resolution date (optional)<input type="date" className={inputClass} value={aeForm.resolution_date} onChange={e => setAeForm({ ...aeForm, resolution_date: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={aeForm.reported_to_ethics} onChange={e => setAeForm({ ...aeForm, reported_to_ethics: e.target.checked })} />Reported to ethics committee</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={aeForm.reported_to_cdsco} onChange={e => setAeForm({ ...aeForm, reported_to_cdsco: e.target.checked })} />Reported to CDSCO</label>
        <button className={submitClass} disabled={busy !== "" || participants.length === 0}>{busy === "safety" ? "Saving…" : "Create safety report"}</button>
        {participants.length === 0 && <p className="text-xs text-slate-600">Add a participant before recording a participant-linked safety event.</p>}
      </form>
    </div>

    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-lg border p-4">
        <h3 className="font-semibold">Trial Research AI</h3>
        <p className="text-sm text-slate-600">This panel answers from authorized structured trial records; it does not read uploaded document text. Use the question field on an extracted document in Trial documents for document-grounded answers. Answers can reflect incomplete records, so verify source records for decisions.</p>
        <form onSubmit={askResearchAI} className="space-y-3">
          <label className="block text-sm">Ask about this trial<input required minLength={2} maxLength={1000} className={inputClass} value={question} onChange={e => setQuestion(e.target.value)} placeholder="How many participants are enrolled?" /></label>
          <button className={submitClass} disabled={busy !== ""}>{busy === "research-ai" ? "Checking trial records…" : "Ask Research AI"}</button>
        </form>
        {answer && <article className="space-y-2 rounded-lg bg-emerald-50 p-4" aria-live="polite"><p className="whitespace-pre-wrap text-sm text-slate-900">{answer.message}</p><p className="text-xs text-slate-600">Source: {answer.source} · {answer.provider}</p></article>}
      </div>
      <div className="space-y-4 rounded-lg border p-4">
        <h3 className="font-semibold">Recorded trial activity</h3>
        <ul className="space-y-2 text-sm">
          <li>Deviations: {deviations.length ? deviations.map(item => `${item.deviation_code} · ${item.status}`).join("; ") : "None recorded"}</li>
          <li>Ethics submissions: {ethics.length ? ethics.map(item => `${item.submission_number} · ${item.status}`).join("; ") : "None recorded"}</li>
          <li>Regulatory records: {regulatory.length ? regulatory.map(item => `CTRI ${item.ctri_status} · NDCT ${item.ndct_compliance_status}`).join("; ") : "None recorded"}</li>
          <li>AE/SAE reports: {safetyEvents.length ? safetyEvents.map(item => `${item.ae_code} · ${item.term}${item.is_serious ? " · Serious" : ""} · ${item.status}`).join("; ") : "None recorded"}</li>
        </ul>
      </div>
    </div>
  </section>;
}
