"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Trial = { id: number; trial_id: string; title: string; study_phase: string; sponsor: string; principal_investigator: string; status: string; is_demo: boolean; target_sample_size: number; enrolled_count: number };
type Metrics = { total_sites: number; active_sites: number; overdue_visits: number; open_deviations: number; total_adverse_events: number; serious_adverse_events: number; ethics_status: string; ctri_status: string; data_quality_score: number };

export default function ResearchDashboardPage() {
  const [trials, setTrials] = useState<Trial[]>([]);
  const [metrics, setMetrics] = useState<Record<number, Metrics>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ trial_id: "", title: "", objectives: "", principal_investigator: "" });

  async function loadTrials() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/trials", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 403 ? "Research workspace access requires a doctor or administrator account." : "Clinical trials could not be loaded.");
      const items: Trial[] = await response.json(); setTrials(items);
      const kpis = await Promise.all(items.map(async trial => {
        const result = await fetch(`/api/trials/${trial.id}/kpis`, { cache: "no-store" });
        return result.ok ? [trial.id, await result.json() as Metrics] as const : null;
      }));
      setMetrics(Object.fromEntries(kpis.filter((item): item is NonNullable<typeof item> => item !== null)));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load clinical trials."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadTrials(); }, []);

  async function createTrial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try {
      const response = await fetch("/api/trials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, study_phase: "Not specified", sponsor: "Not specified", intervention_type: "Not specified", target_sample_size: 0, study_duration_months: 0 }) });
      if (!response.ok) throw new Error("Trial could not be created. Check the fields and your research role.");
      setForm({ trial_id: "", title: "", objectives: "", principal_investigator: "" }); await loadTrials();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create trial."); }
    finally { setCreating(false); }
  }

  return <main className="mx-auto max-w-6xl space-y-7 p-6 md:p-10">
    <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Research workspace · SIH26046</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Clinical trial management</h1><p className="mt-2 text-slate-600">Trial status and operational indicators sourced from the Velora CTMS records.</p></header>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>}
    {loading ? <p className="text-slate-600">Loading trial records…</p> : trials.length === 0 ? <p className="rounded-xl border bg-white p-6 text-slate-600">No trial records are available. Create a trial to begin tracking research activity.</p> : <div className="grid gap-5 lg:grid-cols-2">{trials.map(trial => { const kpi = metrics[trial.id]; return <article key={trial.id} className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-sm text-slate-500">{trial.trial_id}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{trial.status}</span></div><h2 className="text-xl font-semibold">{trial.title}</h2>{trial.is_demo && <p className="inline-block rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">DEMO DATA</p>}<p className="text-sm text-slate-600">{trial.study_phase} · {trial.sponsor} · PI: {trial.principal_investigator}</p><div className="grid grid-cols-2 gap-3 text-sm"><p><strong>{trial.enrolled_count}/{trial.target_sample_size}</strong><br />Participants enrolled</p><p><strong>{kpi?.total_sites ?? "—"}</strong><br />Research sites</p><p><strong>{kpi?.overdue_visits ?? "—"}</strong><br />Overdue visits</p><p><strong>{kpi?.open_deviations ?? "—"}</strong><br />Open deviations</p><p><strong>{kpi?.serious_adverse_events ?? "—"}</strong><br />Serious adverse events</p><p><strong>{kpi?.data_quality_score == null ? "—" : `${kpi.data_quality_score}%`}</strong><br />Verified CRFs</p></div><div className="border-t pt-3 text-sm text-slate-600">Ethics: {kpi?.ethics_status ?? "—"} · CTRI: {kpi?.ctri_status ?? "—"}</div><Link href={`/dashboard/research/trials/${trial.id}`} className="inline-flex rounded-lg border px-4 py-2 text-sm font-semibold text-emerald-800">Open trial workspace</Link></article>; })}</div>}
    <form onSubmit={createTrial} className="grid gap-3 rounded-2xl border bg-white p-6 shadow-sm md:grid-cols-2"><div className="md:col-span-2"><h2 className="text-xl font-semibold">Create a trial record</h2><p className="mt-1 text-sm text-slate-600">Regulatory and ethics states remain unsubmitted until recorded. Enter an approved protocol before enrolling participants.</p></div>{(["trial_id", "title", "principal_investigator", "objectives"] as const).map(key => <label key={key} className="text-sm font-medium text-slate-700">{key.replaceAll("_", " ")}<input required value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>)}<button disabled={creating} className="rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-50">{creating ? "Creating…" : "Create trial"}</button></form>
  </main>;
}
