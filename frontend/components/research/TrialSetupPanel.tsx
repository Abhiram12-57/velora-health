"use client";

import { FormEvent, useEffect, useState } from "react";
import { ctmsRequest, type TrialInvestigator, type TrialProtocolVersion, type TrialSite } from "./ctms-client";

type Props = { trialId: number; initialSites: TrialSite[]; onRefresh: () => Promise<void> };
const fieldClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const buttonClass = "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

export default function TrialSetupPanel({ trialId, initialSites, onRefresh }: Props) {
  const [sites, setSites] = useState(initialSites);
  const [investigators, setInvestigators] = useState<TrialInvestigator[]>([]);
  const [protocols, setProtocols] = useState<TrialProtocolVersion[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [site, setSite] = useState({ site_code: "", facility_name: "", organization: "", city: "", state: "", investigator_name: "", coordinator_name: "", target_participants: "50" });
  const [investigator, setInvestigator] = useState({ site_id: "", full_name: "", role: "", qualification: "", registration_information: "", email: "", phone: "" });
  const [protocol, setProtocol] = useState({ version: "", amendment_number: "0", primary_endpoints: "", secondary_endpoints: "", visit_schedule: "", assessments_schedule: "", approval_status: "Not submitted", effective_date: "" });

  useEffect(() => {
    let mounted = true;
    Promise.all([
      ctmsRequest<TrialInvestigator[]>(`/api/trials/${trialId}/investigators`),
      ctmsRequest<TrialProtocolVersion[]>(`/api/trials/${trialId}/protocols`),
    ]).then(([investigatorRows, protocolRows]) => {
      if (mounted) { setInvestigators(investigatorRows); setProtocols(protocolRows); }
    }).catch(reason => { if (mounted) setError(reason instanceof Error ? reason.message : "Trial setup records could not be loaded."); });
    return () => { mounted = false; };
  }, [trialId]);

  async function submit<T>(key: string, path: string, payload: unknown, onCreated: (record: T) => void) {
    setBusy(key); setError(""); setSuccess("");
    try {
      const record = await ctmsRequest<T>(path, { method: "POST", body: JSON.stringify(payload) });
      onCreated(record);
      await onRefresh();
      setSuccess("Record saved to this trial.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The record could not be saved.");
    } finally { setBusy(""); }
  }

  function createSite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit<TrialSite>("site", `/api/trials/${trialId}/sites`, { ...site, target_participants: Number(site.target_participants) }, record => {
      setSites(current => [record, ...current]);
      setSite({ site_code: "", facility_name: "", organization: "", city: "", state: "", investigator_name: "", coordinator_name: "", target_participants: "50" });
      setInvestigator(current => ({ ...current, site_id: String(record.id) }));
    });
  }

  function createInvestigator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit<TrialInvestigator>("investigator", `/api/trials/${trialId}/investigators`, {
      ...investigator, site_id: Number(investigator.site_id),
      qualification: investigator.qualification || null,
      registration_information: investigator.registration_information || null,
      email: investigator.email || null, phone: investigator.phone || null,
    }, record => { setInvestigators(current => [record, ...current]); setInvestigator({ site_id: String(record.site_id), full_name: "", role: "", qualification: "", registration_information: "", email: "", phone: "" }); });
  }

  function createProtocol(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit<TrialProtocolVersion>("protocol", `/api/trials/${trialId}/protocols`, {
      ...protocol, amendment_number: Number(protocol.amendment_number),
      secondary_endpoints: protocol.secondary_endpoints || null,
      visit_schedule: protocol.visit_schedule || null,
      assessments_schedule: protocol.assessments_schedule || null,
      effective_date: protocol.effective_date || null,
    }, record => { setProtocols(current => [record, ...current]); setProtocol({ version: "", amendment_number: "0", primary_endpoints: "", secondary_endpoints: "", visit_schedule: "", assessments_schedule: "", approval_status: "Not submitted", effective_date: "" }); });
  }

  return <section className="space-y-5 rounded-xl border bg-white p-5">
    <div><h2 className="text-xl font-semibold text-slate-900">Trial setup</h2><p className="mt-1 text-sm text-slate-600">Add trial-scoped sites, investigators, and append-only protocol versions.</p></div>
    {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    <div className="grid gap-6 xl:grid-cols-3">
      <form onSubmit={createSite} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Add research site</h3>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          {(["site_code", "facility_name", "organization", "city", "state", "investigator_name", "coordinator_name"] as const).map(name => <label key={name} className="text-sm capitalize">{name.replaceAll("_", " ")}{name === "coordinator_name" ? " (optional)" : ""}<input className={fieldClass} required={name !== "coordinator_name"} value={site[name]} onChange={event => setSite({ ...site, [name]: event.target.value })} /></label>)}
          <label className="text-sm">Target participants<input type="number" min="0" required className={fieldClass} value={site.target_participants} onChange={event => setSite({ ...site, target_participants: event.target.value })} /></label>
        </div>
        <button className={buttonClass} disabled={busy !== ""}>{busy === "site" ? "Saving site…" : "Create site"}</button>
      </form>

      <form onSubmit={createInvestigator} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Add investigator</h3>
        <label className="block text-sm">Research site<select required className={fieldClass} value={investigator.site_id} onChange={event => setInvestigator({ ...investigator, site_id: event.target.value })}><option value="">Select a site</option>{sites.map(row => <option key={row.id} value={row.id}>{row.site_code} · {row.facility_name}</option>)}</select></label>
        {(["full_name", "role", "qualification", "registration_information", "email", "phone"] as const).map(name => <label key={name} className="block text-sm capitalize">{name.replaceAll("_", " ")}{["qualification", "registration_information", "email", "phone"].includes(name) ? " (optional)" : ""}<input type={name === "email" ? "email" : "text"} required={name === "full_name" || name === "role"} className={fieldClass} value={investigator[name]} onChange={event => setInvestigator({ ...investigator, [name]: event.target.value })} /></label>)}
        <button className={buttonClass} disabled={busy !== "" || sites.length === 0}>{busy === "investigator" ? "Saving investigator…" : "Create investigator"}</button>
        {sites.length === 0 && <p className="text-xs text-slate-600">Create a site before adding an investigator.</p>}
      </form>

      <form onSubmit={createProtocol} className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">Add protocol version</h3>
        <p className="text-xs text-slate-600">Versions are immutable. Add a new version for each amendment; existing versions cannot be overwritten.</p>
        <label className="block text-sm">Version<input required maxLength={20} className={fieldClass} value={protocol.version} onChange={event => setProtocol({ ...protocol, version: event.target.value })} /></label>
        <label className="block text-sm">Amendment number<input type="number" min="0" required className={fieldClass} value={protocol.amendment_number} onChange={event => setProtocol({ ...protocol, amendment_number: event.target.value })} /></label>
        <label className="block text-sm">Primary endpoints<textarea required className={fieldClass} value={protocol.primary_endpoints} onChange={event => setProtocol({ ...protocol, primary_endpoints: event.target.value })} /></label>
        {(["secondary_endpoints", "visit_schedule", "assessments_schedule"] as const).map(name => <label key={name} className="block text-sm capitalize">{name.replaceAll("_", " ")} (optional)<textarea className={fieldClass} value={protocol[name]} onChange={event => setProtocol({ ...protocol, [name]: event.target.value })} /></label>)}
        <label className="block text-sm">Approval status<input className={fieldClass} value={protocol.approval_status} onChange={event => setProtocol({ ...protocol, approval_status: event.target.value })} /></label>
        <label className="block text-sm">Effective date (optional)<input type="date" className={fieldClass} value={protocol.effective_date} onChange={event => setProtocol({ ...protocol, effective_date: event.target.value })} /></label>
        <button className={buttonClass} disabled={busy !== ""}>{busy === "protocol" ? "Saving version…" : "Add version"}</button>
      </form>
    </div>

    <div className="grid gap-5 md:grid-cols-3">
      <div><h3 className="font-semibold">Sites ({sites.length})</h3>{sites.length ? sites.map(row => <p key={row.id} className="mt-2 rounded border p-2 text-sm">{row.site_code} · {row.facility_name} · {row.status}</p>) : <p className="mt-2 text-sm text-slate-500">No sites recorded.</p>}</div>
      <div><h3 className="font-semibold">Investigators ({investigators.length})</h3>{investigators.length ? investigators.map(row => <p key={row.id} className="mt-2 rounded border p-2 text-sm">{row.full_name} · {row.role} · site {row.site_id}</p>) : <p className="mt-2 text-sm text-slate-500">No investigators recorded.</p>}</div>
      <div><h3 className="font-semibold">Protocol history ({protocols.length})</h3>{protocols.length ? protocols.map(row => <p key={row.id} className="mt-2 rounded border p-2 text-sm">v{row.version} · amendment {row.amendment_number} · {row.approval_status}</p>) : <p className="mt-2 text-sm text-slate-500">No protocol versions recorded.</p>}</div>
    </div>
  </section>;
}
