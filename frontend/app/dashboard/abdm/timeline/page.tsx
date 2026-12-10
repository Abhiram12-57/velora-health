"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  FileBadge,
  FileCheck2,
  FileText,
  Filter,
  Layers,
  Pill,
  RefreshCw,
  Shield,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getUnifiedTimeline } from "@/lib/api/abdm";
import type { UnifiedTimelineRecord } from "@/types/abdm";

export default function UnifiedTimelinePage() {
  const [timeline, setTimeline] = useState<UnifiedTimelineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "VELORA" | "ABDM">("ALL");

  const fetchTimeline = async (filter?: string) => {
    try {
      setLoading(true);
      const data = await getUnifiedTimeline(filter);
      setTimeline(data);
    } catch (err) {
      console.error("Failed to fetch unified timeline", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline(sourceFilter);
  }, [sourceFilter]);

  const getCategoryIcon = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes("prescription") || cat.includes("medication")) return <Pill className="h-4 w-4 text-emerald-500" />;
    if (cat.includes("diagnostic") || cat.includes("lab") || cat.includes("blood")) return <Activity className="h-4 w-4 text-teal-500" />;
    if (cat.includes("consultation")) return <Stethoscope className="h-4 w-4 text-purple-500" />;
    return <FileText className="h-4 w-4 text-blue-500" />;
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Back button */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
          <Link href="/dashboard/abdm">
            <ArrowLeft className="h-4 w-4" />
            Back to ABDM Hub
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground mb-2">
            <Activity className="h-3.5 w-3.5 text-teal-500" />
            Interoperable Health Information Exchange
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Unified Health Timeline</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Chronological union of your Velora Health clinical consults and records linked across ABDM health providers.
          </p>
        </div>

        {/* Source Filters */}
        <div className="flex items-center gap-1.5 rounded-xl border border-border/70 p-1 bg-muted/40">
          <button
            onClick={() => setSourceFilter("ALL")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              sourceFilter === "ALL" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All Records
          </button>
          <button
            onClick={() => setSourceFilter("VELORA")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              sourceFilter === "VELORA" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Velora Only
          </button>
          <button
            onClick={() => setSourceFilter("ABDM")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              sourceFilter === "ABDM" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            ABDM Linked Only
          </button>
        </div>
      </div>

      {/* Provenance Guarantee Notice */}
      <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-teal-500 mt-0.5" />
        <div>
          <span className="font-bold text-foreground">Data Provenance Integrity:</span> Every external record imported via ABDM
          strictly preserves origin metadata, source healthcare facility details, and consent references.
          Velora Health never overwrites your primary documents with imported records.
        </div>
      </div>

      {/* Timeline Stream */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading health records…</div>
      ) : timeline.length === 0 ? (
        <Card className="p-12 text-center border-border/60">
          <Layers className="h-8 w-8 text-muted-foreground mx-auto" />
          <h3 className="font-bold text-sm mt-2">No timeline records found</h3>
          <p className="text-xs text-muted-foreground mt-1">Connect your ABHA or upload health documents to begin.</p>
        </Card>
      ) : (
        <div className="relative border-l-2 border-border/70 ml-4 md:ml-8 space-y-8 pl-6 md:pl-8">
          {timeline.map((item) => {
            const isExternal = item.source_origin === "ABDM";
            const dateStr = item.date ? new Date(item.date).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            }) : "Recent";

            return (
              <div key={item.id} className="relative group">
                {/* Timeline node icon */}
                <div className={`absolute -left-[35px] md:-left-[43px] top-1.5 h-8 w-8 rounded-full border-2 bg-background flex items-center justify-center shadow-md ${
                  isExternal ? "border-purple-500 text-purple-500" : "border-teal-500 text-teal-500"
                }`}>
                  {getCategoryIcon(item.category)}
                </div>

                <Card className={`border-border/60 bg-card shadow-sm hover:border-teal-500/40 transition duration-200 ${
                  isExternal ? "border-purple-500/30" : ""
                }`}>
                  <CardHeader className="pb-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base font-bold text-foreground">{item.title}</CardTitle>
                        <Badge variant="outline" className="text-[11px]">
                          {item.category}
                        </Badge>
                      </div>

                      {/* Origin Badge */}
                      {isExternal ? (
                        <Badge variant="secondary" className="bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[11px] font-bold w-fit">
                          ABDM Linked: {item.provenance?.source_facility || "External Facility"}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30 text-[11px] font-bold w-fit">
                          Velora Native
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      <Calendar className="h-3 w-3" />
                      {dateStr}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <p className="text-foreground leading-relaxed">
                      {item.summary}
                    </p>

                    {/* External Provenance Metadata Drawer */}
                    {isExternal && item.provenance && (
                      <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3 text-[11px] space-y-1 text-muted-foreground">
                        <div className="font-bold text-purple-900 dark:text-purple-300 text-xs flex items-center gap-1.5">
                          <FileBadge className="h-3.5 w-3.5 text-purple-500" />
                          External Health Record Provenance
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          <div>
                            <span className="font-medium text-foreground">Source Facility:</span> {item.provenance.source_facility}
                          </div>
                          <div>
                            <span className="font-medium text-foreground">External Identifier:</span> <span className="font-mono">{item.provenance.external_identifier}</span>
                          </div>
                          <div>
                            <span className="font-medium text-foreground">Gateway:</span> {item.provenance.source_system}
                          </div>
                          <div>
                            <span className="font-medium text-foreground">Consent Reference:</span> <span className="font-mono">{item.provenance.consent_reference || "N/A"}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
