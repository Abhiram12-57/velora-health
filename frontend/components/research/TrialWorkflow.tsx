"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Participant = { id: number; subject_id: string; screening_status: string; study_status: string; consent_obtained: boolean };
type Visit = { id: number; participant_id: number; visit_name: string; planned_date: string; actual_date?: string | null; status: string };
type Milestone = { id: number; title: string; target_date: string; completed_date?: string | null; status: string };
type Site = { id: number; site_code: string; facility_name: string; status: string };
type Investigator = { id: number; site_id: number; full_name: string; role: string; is_active: boolean };
type Section = "participants" | "visits" | "milestones" | "sites" | "investigators" | "safety" | "ethics" | "regulatory" | "documents";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers }, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || (response.status === 403 ? "You are not authorized for this trial." : "The CTMS request failed."));
  return body as T;
}

export default function TrialWorkflow({ trialId, initialSites, onRefresh }: { trialId: number; initialSites: Site[]; onRefresh: () => Promise<void> }) {
  const [activeSection, setActiveSection] = useState<Section>("participants");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [sites, setSites] = useState<Site[]>(initialSites);
  const [investigators, setInvestigators] = useState<Investigator[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [subjectId, setSubjectId] = useState("");
  const [consentDate, setConsentDate] = useState("");
  const [consentDocumented, setConsentDocumented] = useState(false);
  const [siteId, setSiteId] = useState<number>();
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");
  const [visitName, setVisitName] = useState("");
  const [visitDate, setVisitDate] = useState("");

  useEffect(() => {
    setSites(initialSites);
    setSiteId(current => current ?? initialSites.find(site => site.status === "Active")?.id);
  }, [initialSites]);

  const load = useCallback(async (section: Section) => {
    setError(""); setLoading(true);
    try {
      if (section === "participants") setParticipants(await request<Participant[]>(`/api/trials/${trialId}/participants`));
      if (section === "visits") setVisits(await request<Visit[]>(`/api/trials/${trialId}/visits`));
      if (section === "milestones") setMilestones(await request<Milestone[]>(`/api/trials/${trialId}/milestones`));
      if (section === "investigators") setInvestigators(await request<Investigator[]>(`/api/trials/${trialId}/investigators`));
      if (section === "sites") setSites((await request<{ sites: Site[] }>(`/api/trials/${trialId}`)).sites);
      setSiteId(current => current ?? initialSites.find(site => site.status === "Active")?.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load CTMS workflows."); }
    finally { setLoading(false); }
  }, [trialId, initialSites]);
  useEffect(() => { void load("participants"); }, [load]);

  async function mutate(action: () => Promise<unknown>) {
    setBusy(true); setError("");
    try { await action(); await load(activeSection); await onRefresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "The change could not be saved."); }
    finally { setBusy(false); }
  }

  async function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!siteId) return;
    await mutate(() => request(`/api/trials/${trialId}/participants`, { method: "POST", body: JSON.stringify({ site_id: siteId, subject_id: subjectId, screening_status: "Eligible", study_status: "Enrolled", consent_obtained: consentDocumented, consent_date: consentDate }) }));
    setSubjectId(""); setConsentDate(""); setConsentDocumented(false);
  }
  async function addVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const participant = participants[0]; if (!participant) return;
    await mutate(() => request(`/api/trials/${trialId}/visits`, { method: "POST", body: JSON.stringify({ participant_id: participant.id, visit_name: visitName, planned_date: visitDate }) }));
    setVisitName(""); setVisitDate("");
  }
  async function addMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await mutate(() => request(`/api/trials/${trialId}/milestones`, { method: "POST", body: JSON.stringify({ title: milestoneTitle, target_date: milestoneDate, status: "Planned" }) }));
    setMilestoneTitle(""); setMilestoneDate("");
  }

  return <section className="space-y-5 rounded-xl border bg-white p-5">
    <nav aria-label="Trial workflow sections" className="flex flex-wrap gap-2 text-sm">{(["participants", "visits", "milestones", "sites", "investigators", "safety", "ethics", "regulatory", "documents"] as Section[]).map(section => <button key={section} type="button" aria-pressed={activeSection === section} onClick={() => { setActiveSection(section); void load(section); }} className={`rounded-full border px-3 py-1 capitalize ${activeSection === section ? "bg-emerald-700 text-white" : "text-emerald-800"}`}>{section}</button>)}</nav>
    {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
    {loading && <p role="status" className="text-sm text-slate-600">Loading trial workflow records…</p>}
    {activeSection === "participants" && <div id="participants" className="grid gap-5 md:grid-cols-2">
      <div><h2 className="font-semibold">Participants</h2>{participants.length ? participants.map(person => <article key={person.id} className="mt-2 flex items-center justify-between rounded border p-3 text-sm"><span>{person.subject_id} · {person.screening_status} · {person.study_status}</span><select aria-label={`Update ${person.subject_id} status`} value={person.study_status} disabled={busy} onChange={event => void mutate(() => request(`/api/trials/${trialId}/participants/${person.id}`, { method: "PATCH", body: JSON.stringify({ study_status: event.target.value }) }))} className="rounded border p-1">{["Screened", "Eligible", "Screen Failure", "Enrolled", "Randomized", "Active", "Completed", "Withdrawn"].map(value => <option key={value}>{value}</option>)}</select></article>) : <p className="mt-2 text-sm text-slate-500">No participants recorded.</p>}</div>
      <form onSubmit={addParticipant} className="space-y-2"><h3 className="font-semibold">Enroll eligible participant</h3><p className="text-xs text-slate-600">Use a pseudonymous subject ID. Confirm only after signed consent is documented.</p><select aria-label="Research site" value={siteId ?? ""} onChange={event => setSiteId(Number(event.target.value))} required className="w-full rounded border p-2">{sites.filter(site => site.status === "Active").map(site => <option key={site.id} value={site.id}>{site.site_code} · {site.facility_name}</option>)}</select><input required value={subjectId} onChange={event => setSubjectId(event.target.value)} placeholder="Pseudonymous subject ID" className="w-full rounded border p-2" /><label className="flex items-center gap-2 text-sm"><input required type="checkbox" checked={consentDocumented} onChange={event => setConsentDocumented(event.target.checked)} />Documented informed consent has been obtained</label><label className="block text-sm">Consent date<input required type="date" value={consentDate} onChange={event => setConsentDate(event.target.value)} className="mt-1 w-full rounded border p-2" /></label><button disabled={busy || !siteId || !consentDocumented} className="rounded bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Record consent and enroll</button></form>
    </div>}
    {activeSection === "visits" && <div id="visits" className="grid gap-5 md:grid-cols-2"><div><h2 className="font-semibold">Visits</h2>{visits.length ? visits.map(visit => <article key={visit.id} className="mt-2 flex items-center justify-between rounded border p-3 text-sm"><span>{visit.visit_name} · {visit.planned_date} · {visit.status}</span><select aria-label={`Update ${visit.visit_name} status`} value={visit.status} disabled={busy} onChange={event => { const patch = { status: event.target.value, ...(event.target.value === "Completed" ? { actual_date: new Date().toISOString().slice(0, 10) } : {}) }; void mutate(() => request(`/api/trials/${trialId}/visits/${visit.id}`, { method: "PATCH", body: JSON.stringify(patch) })); }} className="rounded border p-1">{["Scheduled", "Completed", "Missed", "Rescheduled", "Cancelled"].map(value => <option key={value}>{value}</option>)}</select></article>) : <p className="mt-2 text-sm text-slate-500">No visits recorded.</p>}</div><form onSubmit={addVisit} className="space-y-2"><h3 className="font-semibold">Schedule visit</h3><p className="text-xs text-slate-600">A visit will be assigned to the first listed participant.</p><input required value={visitName} onChange={event => setVisitName(event.target.value)} placeholder="Visit name" className="w-full rounded border p-2" /><input required type="date" value={visitDate} onChange={event => setVisitDate(event.target.value)} className="w-full rounded border p-2" /><button disabled={busy || participants.length === 0} className="rounded border px-3 py-2 text-sm">Schedule visit</button></form></div>}
    {activeSection === "milestones" && <div id="milestones" className="grid gap-5 md:grid-cols-2"><div><h2 className="font-semibold">Milestones</h2>{milestones.length ? milestones.map(milestone => <article key={milestone.id} className="mt-2 flex items-center justify-between rounded border p-3 text-sm"><span>{milestone.title} · due {milestone.target_date} · {milestone.status}</span><select aria-label={`Update ${milestone.title} status`} value={milestone.status} disabled={busy} onChange={event => { const status = event.target.value; void mutate(() => request(`/api/trials/${trialId}/milestones/${milestone.id}`, { method: "PATCH", body: JSON.stringify({ status, ...(status === "Completed" ? { completed_date: new Date().toISOString().slice(0, 10) } : {}) }) })); }} className="rounded border p-1">{["Planned", "In Progress", "Completed", "Delayed", "Cancelled"].map(value => <option key={value}>{value}</option>)}</select></article>) : <p className="mt-2 text-sm text-slate-500">No milestones recorded.</p>}</div><form onSubmit={addMilestone} className="space-y-2"><h3 className="font-semibold">Add milestone</h3><input required value={milestoneTitle} onChange={event => setMilestoneTitle(event.target.value)} placeholder="Milestone" className="w-full rounded border p-2" /><input required type="date" value={milestoneDate} onChange={event => setMilestoneDate(event.target.value)} className="w-full rounded border p-2" /><button disabled={busy} className="rounded border px-3 py-2 text-sm">Save milestone</button></form></div>}
    {activeSection === "sites" && <div id="sites"><h2 className="font-semibold">Sites</h2>{sites.length ? sites.map(site => <article key={site.id} className="mt-2 flex items-center justify-between rounded border p-3 text-sm"><span>{site.site_code} · {site.facility_name} · {site.status}</span><select aria-label={`Update ${site.site_code} site status`} value={site.status} disabled={busy} onChange={event => void mutate(() => request(`/api/trials/${trialId}/sites/${site.id}`, { method: "PATCH", body: JSON.stringify({ status: event.target.value }) }))} className="rounded border p-1"><option>Active</option><option>Inactive</option><option>Planning</option><option>Closed</option></select></article>) : <p className="mt-2 text-sm text-slate-500">No sites recorded.</p>}</div>}
    {activeSection === "investigators" && <div id="investigators"><h2 className="font-semibold">Investigators</h2>{investigators.length ? investigators.map(person => <article key={person.id} className="mt-2 flex items-center justify-between rounded border p-3 text-sm"><span>{person.full_name} · {person.role} · site {person.site_id}</span><select aria-label={`Update ${person.full_name} status`} value={person.is_active ? "Active" : "Inactive"} disabled={busy} onChange={event => void mutate(() => request(`/api/trials/${trialId}/investigators/${person.id}`, { method: "PATCH", body: JSON.stringify({ is_active: event.target.value === "Active" }) }))} className="rounded border p-1"><option>Active</option><option>Inactive</option></select></article>) : <p className="mt-2 text-sm text-slate-500">No investigators recorded.</p>}</div>}
    {activeSection === "safety" && <div id="safety"><h2 className="font-semibold">Safety reports</h2><p className="text-sm text-slate-600">Safety reports are shown in the trial dossier. Status changes are tracked there when events are recorded.</p></div>}
    {activeSection === "ethics" && <div id="ethics"><h2 className="font-semibold">Ethics tracking</h2><p className="text-sm text-slate-600">Ethics workflow states are shown in the dossier. Status transitions are checked by the server.</p></div>}
    {activeSection === "regulatory" && <div id="regulatory"><h2 className="font-semibold">Regulatory / CTRI / NDCT</h2><p className="text-sm text-slate-600">Tracking reflects recorded local data. No external registration or compliance is implied.</p></div>}
    {activeSection === "documents" && <div id="documents"><h2 className="font-semibold">Documents</h2><p className="text-sm text-slate-600">Document upload and grounded Q&amp;A are available in the document section below.</p></div>}
  </section>;
}
