"use client";

import { useCallback, useEffect, useState } from "react";

type Option = { label: string; score: number; is_safety_trigger: boolean };
type Question = { id: string; category: string; question: string; options: Option[] };
type HistoryItem = { id: number; percentage_score: number; severity_level: string; high_risk_flag: boolean; created_at: string };
type Result = { percentage_score: number; severity_level: string; high_risk_flag: boolean; crisis_helpline_info?: Record<string, string> | null; educational_guidance: string; ai_explanation?: string; disclaimer: string };

export default function MentalWellnessPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [answers, setAnswers] = useState<Record<string, Option>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await fetch("/api/assessments/history", { cache: "no-store" });
      if (!response.ok) throw new Error("Assessment history could not be loaded.");
      setHistory(await response.json());
    } catch (e) {
      setHistoryError(e instanceof Error ? e.message : "Assessment history could not be loaded.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => { void loadHistory(); }, [loadHistory]);

  async function start() {
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/assessments/questions", { cache: "no-store" });
      if (!response.ok) throw new Error("Questions could not be loaded. Please try again.");
      setQuestions(await response.json()); setAnswers({});
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to start assessment."); }
    finally { setBusy(false); }
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/assessments/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent_given: consentAccepted, assessment_type: "STRESS_TRAUMA_SCREENING", answers: questions.map(q => ({
          question_id: q.id, category: q.category, selected_option: answers[q.id].label,
          score_value: answers[q.id].score, is_safety_trigger: answers[q.id].is_safety_trigger,
        })) }),
      });
      if (!response.ok) throw new Error("Your responses could not be saved. Please try again.");
      setResult(await response.json()); setQuestions([]); await loadHistory();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit assessment."); }
    finally { setBusy(false); }
  }

  const answered = Object.keys(answers).length;
  const trend = [...history].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const trendPoints = trend.map((item, index) => ({
    item,
    x: trend.length === 1 ? 360 : 44 + index * (632 / (trend.length - 1)),
    y: 208 - (Math.max(0, Math.min(100, item.percentage_score)) / 100) * 168,
  }));
  return <main className="mx-auto max-w-4xl space-y-6 p-4 text-foreground sm:p-6 md:p-10">
    <header className="space-y-2"><p className="text-sm font-semibold uppercase tracking-wide text-primary">Mental wellness</p>
      <h1 className="text-3xl font-bold text-foreground">Stress and wellbeing check-in</h1>
      <p className="max-w-3xl text-muted-foreground">A private, self-reported screening to help you reflect on stress, sleep, support, and recent changes. It is educational and is not a medical or psychiatric diagnosis.</p></header>

    {!questions.length && !result && <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-card-foreground">Check in at your own pace</h2><p className="mt-2 text-muted-foreground">You can review your responses before submitting. Your results are saved to your account history.</p>
      <label className="mt-4 flex items-start gap-3 text-sm text-foreground"><input type="checkbox" className="mt-1 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" checked={consentAccepted} onChange={event => setConsentAccepted(event.target.checked)} /><span>I understand this is an optional educational screening, not a diagnosis, and consent to saving my answers and result in my Velora account.</span></label>
      <button disabled={busy || !consentAccepted} onClick={start} className="mt-5 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Loading…" : "Start assessment"}</button>
    </section>}

    {questions.length > 0 && <section className="space-y-5">
      <div className="sticky top-0 z-10 rounded-xl border border-border bg-card/95 p-4 text-foreground shadow-sm backdrop-blur"><div className="flex justify-between text-sm"><span>Progress</span><span>{answered} of {questions.length}</span></div><div className="mt-2 h-2 rounded bg-muted" role="progressbar" aria-label="Assessment progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered}><div className="h-2 rounded bg-primary transition-all" style={{ width: `${answered / questions.length * 100}%` }} /></div></div>
      {questions.map((q, i) => <article key={q.id} className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-primary">{q.category} · {i + 1}</p><h2 className="mt-2 font-semibold text-card-foreground">{q.question}</h2><div className="mt-4 grid gap-2">{q.options.map(option => <label key={option.label} className={`cursor-pointer rounded-lg border p-3 text-sm text-foreground transition focus-within:ring-2 focus-within:ring-ring ${answers[q.id]?.label === option.label ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}><input type="radio" className="mr-3 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" name={q.id} checked={answers[q.id]?.label === option.label} onChange={() => setAnswers(prev => ({ ...prev, [q.id]: option }))} />{option.label}</label>)}</div></article>)}
      <button disabled={busy || answered !== questions.length} onClick={submit} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Saving…" : "Submit responses"}</button>
    </section>}

    {result && <section className="space-y-4 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm"><p className="text-sm font-semibold uppercase tracking-wide text-primary">Screening result</p><h2 className="text-2xl font-bold text-card-foreground">{result.severity_level.replaceAll("_", " ")} · {result.percentage_score}%</h2><p>{result.educational_guidance}</p>{result.ai_explanation && <div className="rounded-xl bg-muted/50 p-4"><h3 className="font-semibold">Reflection and next steps</h3><p className="mt-2 whitespace-pre-line text-muted-foreground">{result.ai_explanation}</p></div>}{result.high_risk_flag && <div role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-foreground"><strong>Immediate support may help.</strong><p className="mt-1">If you may harm yourself or are in immediate danger, contact local emergency services or go to the nearest emergency department now. Reach out to someone you trust and stay with them if possible.</p>{result.crisis_helpline_info && <ul className="mt-3 list-inside list-disc">{Object.entries(result.crisis_helpline_info).map(([name, number]) => <li key={name}>{name}: <a className="font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={`tel:${number.split(" ")[0]}`}>{number}</a></li>)}</ul>}</div>}<p className="text-sm text-muted-foreground">{result.disclaimer}</p><button onClick={() => setResult(null)} className="rounded-lg border border-border px-4 py-2 font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Done</button></section>}

    {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-foreground">{error}</p>}
    {!questions.length && !result && <section className="space-y-4 rounded-2xl border border-border bg-card p-6 text-card-foreground">
      <div><h2 className="text-xl font-semibold">Assessment history</h2><p className="mt-1 text-sm text-muted-foreground">Reported screening score over time. These results are screening indicators and are not a diagnosis.</p></div>
      {historyLoading ? <p role="status" className="text-muted-foreground">Loading assessment history…</p> : historyError ? <div role="alert" className="space-y-2 text-destructive"><p>{historyError}</p><button onClick={() => void loadHistory()} className="rounded-lg border border-border px-3 py-2 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Retry</button></div> : history.length === 0 ? <p className="text-muted-foreground">No completed assessments are available yet.</p> : <>
        <div className="overflow-x-auto"><svg className="h-64 min-w-[540px] w-full" viewBox="0 0 720 240" role="img" aria-label="Reported screening score over time. These screening indicators are not a diagnosis.">
          {[0, 50, 100].map(value => { const y = 208 - value / 100 * 168; return <g key={value}><line x1="44" x2="676" y1={y} y2={y} stroke="var(--border)" strokeDasharray="4 4" /><text x="8" y={y + 4} fontSize="12" className="fill-muted-foreground">{value}</text></g>; })}
          {trendPoints.length > 1 && <polyline points={trendPoints.map(point => `${point.x},${point.y}`).join(" ")} fill="none" stroke="var(--primary)" strokeWidth="3" />}
          {trendPoints.map(({ item, x, y }) => <g key={item.id}><circle cx={x} cy={y} r="7" fill={item.high_risk_flag ? "var(--destructive)" : "var(--primary)"}><title>{new Date(item.created_at).toLocaleDateString()}: {item.percentage_score}%, {item.severity_level.replaceAll("_", " ")}{item.high_risk_flag ? ", safety support was recommended" : ""}</title></circle><text x={x} y="229" textAnchor="middle" fontSize="11" className="fill-muted-foreground">{new Date(item.created_at).toLocaleDateString()}</text></g>)}
        </svg></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm text-foreground"><caption className="sr-only">Assessment date, reported screening score, and risk indication</caption><thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 pr-3">Assessment date</th><th className="py-2 pr-3">Reported screening score</th><th className="py-2">Risk indication</th></tr></thead><tbody>{[...trend].reverse().map(item => <tr key={item.id} className="border-b border-border last:border-0"><td className="py-2 pr-3">{new Date(item.created_at).toLocaleDateString()}</td><td className="py-2 pr-3">{item.percentage_score}%</td><td className="py-2">{item.high_risk_flag ? "Safety support recommended" : item.severity_level.replaceAll("_", " ")}</td></tr>)}</tbody></table></div>
      </>}
    </section>}
    {!questions.length && !result && <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground"><h2 className="text-xl font-semibold">Your assessment history</h2>{history.length ? <ul className="mt-3 divide-y divide-border">{history.map(item => <li key={item.id} className="flex justify-between py-3"><span>{new Date(item.created_at).toLocaleDateString()}</span><span>{item.severity_level.replaceAll("_", " ")} · {item.percentage_score}%</span></li>)}</ul> : <p className="mt-2 text-muted-foreground">No completed assessments are available yet.</p>}</section>}
  </main>;
}
