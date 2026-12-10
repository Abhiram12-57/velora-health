"use client";

import { useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronRight, HeartPulse, LineChart, Plus, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface BiomarkerPoint {
  date: string;
  value: number;
  notes?: string;
}

export interface BiomarkerSeries {
  id: string;
  name: string;
  category: "metabolic" | "cardio" | "renal" | "hematology" | "thyroid";
  unit: string;
  normalRange: [number, number];
  targetRangeText: string;
  history: BiomarkerPoint[];
  description: string;
}

const INITIAL_BIOMARKERS: BiomarkerSeries[] = [
  {
    id: "fbs",
    name: "Fasting Blood Glucose",
    category: "metabolic",
    unit: "mg/dL",
    normalRange: [70, 99],
    targetRangeText: "70 – 99 mg/dL (Normoglycemic)",
    description: "Evaluates fasting glycemic homeostasis and insulin sensitivity.",
    history: [
      { date: "2025-10-15", value: 112, notes: "Post-festive screening" },
      { date: "2025-12-10", value: 104, notes: "Started dietary modifications" },
      { date: "2026-02-18", value: 94, notes: "Fasting morning panel" },
      { date: "2026-05-20", value: 91, notes: "Routine follow-up" },
      { date: "2026-08-15", value: 88, notes: "Optimal reference" },
    ],
  },
  {
    id: "hba1c",
    name: "Hemoglobin A1c (HbA1c)",
    category: "metabolic",
    unit: "%",
    normalRange: [4.0, 5.6],
    targetRangeText: "4.0 – 5.6 % (Non-Diabetic)",
    description: "3-month weighted average of plasma glucose concentrations.",
    history: [
      { date: "2025-08-10", value: 6.2, notes: "Pre-diabetic threshold" },
      { date: "2025-11-20", value: 5.8, notes: "Lifestyle adjustment" },
      { date: "2026-03-05", value: 5.5, notes: "Normalized baseline" },
      { date: "2026-07-22", value: 5.3, notes: "Optimal glycemic control" },
    ],
  },
  {
    id: "cholesterol",
    name: "Total Cholesterol",
    category: "cardio",
    unit: "mg/dL",
    normalRange: [125, 200],
    targetRangeText: "< 200 mg/dL (Desirable)",
    description: "Combined lipid sterol concentration in systemic arterial blood.",
    history: [
      { date: "2025-09-12", value: 218, notes: "Elevated baseline" },
      { date: "2026-01-14", value: 195, notes: "Improved lipid profile" },
      { date: "2026-04-20", value: 182, notes: "Desirable range" },
      { date: "2026-08-10", value: 174, notes: "Cardioprotective level" },
    ],
  },
  {
    id: "creatinine",
    name: "Serum Creatinine",
    category: "renal",
    unit: "mg/dL",
    normalRange: [0.7, 1.2],
    targetRangeText: "0.7 – 1.2 mg/dL (Nominal eGFR)",
    description: "Breakdown product of muscle metabolism cleared by the kidneys.",
    history: [
      { date: "2025-10-15", value: 1.05, notes: "Normal baseline" },
      { date: "2026-02-18", value: 0.98, notes: "Well hydrated" },
      { date: "2026-08-15", value: 0.92, notes: "Healthy renal clearance" },
    ],
  },
  {
    id: "hemoglobin",
    name: "Hemoglobin (Hb)",
    category: "hematology",
    unit: "g/dL",
    normalRange: [13.5, 17.5],
    targetRangeText: "13.5 – 17.5 g/dL (Adult Male)",
    description: "Iron-rich oxygen carrying metalloprotein in red blood cells.",
    history: [
      { date: "2025-08-10", value: 12.8, notes: "Mild anemia flagged" },
      { date: "2025-11-20", value: 13.9, notes: "Iron supplementation" },
      { date: "2026-04-20", value: 14.8, notes: "Robust erythropoiesis" },
      { date: "2026-08-15", value: 15.2, notes: "Optimal oxygenation" },
    ],
  },
  {
    id: "tsh",
    name: "Thyroid Stimulating Hormone (TSH)",
    category: "thyroid",
    unit: "uIU/mL",
    normalRange: [0.4, 4.0],
    targetRangeText: "0.4 – 4.0 uIU/mL (Euthyroid)",
    description: "Pituitary hormone regulating systemic metabolic equilibrium.",
    history: [
      { date: "2025-09-12", value: 3.4, notes: "Normal thyroid status" },
      { date: "2026-03-05", value: 2.8, notes: "Euthyroid steady state" },
      { date: "2026-08-10", value: 2.1, notes: "Stable endocrine function" },
    ],
  },
];

export function BiomarkerTracker() {
  const [seriesList, setSeriesList] = useState<BiomarkerSeries[]>(INITIAL_BIOMARKERS);
  const [activeSeriesId, setActiveSeriesId] = useState<string>("fbs");

  // New reading form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [readingDate, setReadingDate] = useState(new Date().toISOString().slice(0, 10));
  const [readingValue, setReadingValue] = useState("");
  const [readingNotes, setReadingNotes] = useState("");

  const activeSeries = seriesList.find((s) => s.id === activeSeriesId) || seriesList[0];

  const { latest, previous, delta, deltaPercent, isImproving, status } = useMemo(() => {
    const pts = activeSeries.history;
    const cur = pts[pts.length - 1];
    const prev = pts.length > 1 ? pts[pts.length - 2] : cur;

    const diff = cur ? cur.value - prev.value : 0;
    const pct = prev && prev.value !== 0 ? (diff / prev.value) * 100 : 0;

    let stat: "optimal" | "caution" | "alert" = "optimal";
    if (cur) {
      if (cur.value < activeSeries.normalRange[0] || cur.value > activeSeries.normalRange[1]) {
        stat = "caution";
      }
    }

    const improving = activeSeries.id === "hemoglobin" ? diff >= 0 : diff <= 0;

    return {
      latest: cur,
      previous: prev,
      delta: diff,
      deltaPercent: pct,
      isImproving: improving,
      status: stat,
    };
  }, [activeSeries]);

  function handleAddReading(e: React.FormEvent) {
    e.preventDefault();
    const val = parseFloat(readingValue);
    if (isNaN(val)) return;

    const newPt: BiomarkerPoint = {
      date: readingDate,
      value: val,
      notes: readingNotes.trim() || undefined,
    };

    setSeriesList((prev) =>
      prev.map((s) => {
        if (s.id === activeSeriesId) {
          const updatedHistory = [...s.history, newPt].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          return { ...s, history: updatedHistory };
        }
        return s;
      })
    );

    setShowAddModal(false);
    setReadingValue("");
    setReadingNotes("");
  }

  // SVG Chart Geometry Calculation
  const chartPoints = useMemo(() => {
    const pts = activeSeries.history;
    if (pts.length === 0) return { path: "", dots: [] };

    const minVal = Math.min(...pts.map((p) => p.value), activeSeries.normalRange[0] * 0.9);
    const maxVal = Math.max(...pts.map((p) => p.value), activeSeries.normalRange[1] * 1.1);
    const range = maxVal - minVal || 1;

    const width = 600;
    const height = 200;
    const paddingX = 40;
    const paddingY = 25;

    const mapped = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? width / 2
          : paddingX + (idx / (pts.length - 1)) * (width - 2 * paddingX);
      const y = height - paddingY - ((p.value - minVal) / range) * (height - 2 * paddingY);
      return { x, y, point: p };
    });

    const pathString = mapped.reduce(
      (acc, pt, i) => (i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`),
      ""
    );

    const areaString =
      mapped.length > 0
        ? `${pathString} L ${mapped[mapped.length - 1].x},${height - paddingY} L ${mapped[0].x},${height - paddingY} Z`
        : "";

    // Target range Y positions
    const targetY1 = height - paddingY - ((activeSeries.normalRange[1] - minVal) / range) * (height - 2 * paddingY);
    const targetY2 = height - paddingY - ((activeSeries.normalRange[0] - minVal) / range) * (height - 2 * paddingY);

    return {
      path: pathString,
      area: areaString,
      dots: mapped,
      targetY1,
      targetY2,
      minVal,
      maxVal,
      height,
      width,
    };
  }, [activeSeries]);

  return (
    <div className="space-y-6">
      {/* Header & Modal CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <span>Longitudinal Lab Biomarker Trends</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Visualize your clinical biomarker evolution over time with reference target bands.
          </p>
        </div>

        <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold gap-1.5 h-9">
              <Plus className="h-4 w-4" />
              Log New Lab Reading
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">Log {activeSeries.name}</DialogTitle>
              <DialogDescription className="text-xs">
                Enter your test result value from a recent clinical laboratory report.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddReading} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="b-date" className="text-xs font-semibold">Test Collection Date</Label>
                <Input
                  id="b-date"
                  type="date"
                  value={readingDate}
                  onChange={(e) => setReadingDate(e.target.value)}
                  required
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-val" className="text-xs font-semibold">
                  Test Value ({activeSeries.unit})
                </Label>
                <Input
                  id="b-val"
                  type="number"
                  step="0.01"
                  value={readingValue}
                  onChange={(e) => setReadingValue(e.target.value)}
                  placeholder={`e.g. ${activeSeries.normalRange[0] + 5}`}
                  required
                  className="h-9 text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Reference Target: {activeSeries.targetRangeText}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-notes" className="text-xs font-semibold">Clinical Notes / Lab Center (Optional)</Label>
                <Input
                  id="b-notes"
                  value={readingNotes}
                  onChange={(e) => setReadingNotes(e.target.value)}
                  placeholder="e.g. Apollo Diagnostics fasting test"
                  className="h-9 text-xs"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)} className="text-xs">
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold">
                  Save Reading
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Biomarker Selector Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {seriesList.map((s) => {
          const isActive = s.id === activeSeriesId;
          return (
            <button
              key={s.id}
              onClick={() => setActiveSeriesId(s.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-bold"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <span>{s.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm">
          <span className="text-[11px] text-muted-foreground font-medium">Most Recent Reading</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-foreground">
              {latest?.value ?? "—"}
            </span>
            <span className="text-xs font-bold text-muted-foreground">{activeSeries.unit}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">Tested on {latest?.date || "—"}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm">
          <span className="text-[11px] text-muted-foreground font-medium">Trend & Delta</span>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-0.5 text-sm font-bold ${
                isImproving
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {delta > 0 ? (
                <ArrowUpRight className="h-4 w-4" />
              ) : delta < 0 ? (
                <ArrowDownRight className="h-4 w-4" />
              ) : null}
              {Math.abs(delta).toFixed(2)} {activeSeries.unit} ({Math.abs(deltaPercent).toFixed(1)}%)
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground">Compared to previous test</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm">
          <span className="text-[11px] text-muted-foreground font-medium">Clinical Target Range</span>
          <div className="flex items-center gap-1.5 pt-0.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-bold text-foreground truncate">{activeSeries.targetRangeText}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">{activeSeries.description}</p>
        </div>
      </div>

      {/* Interactive Trend Chart */}
      <div className="rounded-3xl border border-border bg-card/90 p-5 sm:p-6 space-y-4 shadow-sm backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LineChart className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">{activeSeries.name} Evolution</h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span>Lab Readings</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-emerald-500/20 border border-emerald-500/40" />
              <span>Normal Target Zone</span>
            </span>
          </div>
        </div>

        {/* SVG Curve Canvas */}
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox="0 0 600 200"
            className="w-full min-w-[500px] h-48 drop-shadow-sm select-none"
            aria-label={`${activeSeries.name} trend chart`}
          >
            <defs>
              <linearGradient id="biomarkerAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" className="text-primary" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" className="text-primary" />
              </linearGradient>
            </defs>

            {/* Target Normal Range Shading Band */}
            {chartPoints.targetY1 !== undefined && chartPoints.targetY2 !== undefined && (
              <rect
                x="30"
                y={Math.min(chartPoints.targetY1, chartPoints.targetY2)}
                width="540"
                height={Math.abs(chartPoints.targetY2 - chartPoints.targetY1)}
                className="fill-emerald-500/10 dark:fill-emerald-400/10"
                rx="4"
              />
            )}

            {/* Chart Grid Lines */}
            <line x1="40" y1="175" x2="560" y2="175" stroke="currentColor" strokeWidth="0.8" className="text-border/60" />
            <line x1="40" y1="100" x2="560" y2="100" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" className="text-border/40" />
            <line x1="40" y1="25" x2="560" y2="25" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" className="text-border/40" />

            {/* Shaded Area Fill */}
            {chartPoints.area && (
              <path d={chartPoints.area} fill="url(#biomarkerAreaGradient)" />
            )}

            {/* Main Trend Line Curve */}
            {chartPoints.path && (
              <path
                d={chartPoints.path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-primary"
              />
            )}

            {/* Interactive Data Point Dots */}
            {chartPoints.dots.map((d, i) => (
              <g key={d.point.date + i} className="group cursor-pointer">
                <circle
                  cx={d.x}
                  cy={d.y}
                  r="5"
                  className="fill-primary stroke-background stroke-2 transition transform group-hover:scale-125 shadow-md"
                />
                <text
                  x={d.x}
                  y={d.y - 10}
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-foreground opacity-90 group-hover:opacity-100"
                >
                  {d.point.value}
                </text>
                <text
                  x={d.x}
                  y={192}
                  textAnchor="middle"
                  className="text-[9px] fill-muted-foreground"
                >
                  {d.point.date.slice(5)}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Historical Test Logs Table */}
        <div className="pt-3 border-t border-border space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Test Logs History</p>
          <div className="space-y-1.5">
            {activeSeries.history
              .slice()
              .reverse()
              .map((item, idx) => (
                <div
                  key={item.date + idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-card/60 border border-border/60 text-xs hover:border-primary/30 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{item.date}</span>
                    {item.notes && <span className="text-[11px] text-muted-foreground">— {item.notes}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">
                      {item.value} {activeSeries.unit}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      Recorded
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
