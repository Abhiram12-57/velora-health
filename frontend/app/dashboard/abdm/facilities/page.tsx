"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Compass,
  FileBadge,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { searchHFRFacilities } from "@/lib/api/abdm";
import type { HFRFacility } from "@/types/abdm";

const FACILITY_TYPES = [
  { id: "all", label: "All Facilities" },
  { id: "Hospital", label: "Hospital" },
  { id: "Clinic", label: "Clinic" },
  { id: "Laboratory", label: "Laboratory" },
  { id: "Diagnostic Centre", label: "Diagnostic Centre" },
  { id: "Imaging Centre", label: "Imaging Centre" },
  { id: "Pharmacy", label: "Pharmacy" },
];

export default function FacilitiesDiscoveryPage() {
  const [facilities, setFacilities] = useState<HFRFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedState, setSelectedState] = useState("");

  const handleSearch = async () => {
    try {
      setLoading(true);
      const results = await searchHFRFacilities({
        q: searchQuery,
        type: selectedType,
        state: selectedState || undefined,
      });
      setFacilities(results);
    } catch (err) {
      console.error("Failed to search facilities", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [selectedType]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Back link */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
          <Link href="/dashboard/abdm">
            <ArrowLeft className="h-4 w-4" />
            Back to ABDM Hub
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground mb-2">
          <Building2 className="h-3.5 w-3.5 text-teal-500" />
          Health Facility Registry (HFR)
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Find Healthcare Facilities</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search and discover verified healthcare providers registered with India&apos;s National Health Facility Registry.
        </p>
      </div>

      {/* Demo Data Notice Banner */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-700 dark:text-amber-300 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
        <div>
          <span className="font-bold">Sandbox / Development Data Notice:</span> Unless connected to official live NHA Sandbox
          registry credentials, items displayed below represent verified structural fixtures clearly tagged as{" "}
          <strong>DEMO DATA</strong>. They illustrate registry discovery schema compliance without fabricating government outcomes.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-6 shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search facility name or HFR ID…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-4">
            <input
              type="text"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              placeholder="Filter by State (e.g. Delhi, Maharashtra)"
              className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-2">
            <Button onClick={handleSearch} className="w-full bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold">
              Search
            </Button>
          </div>
        </div>

        {/* Facility Type Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
          {FACILITY_TYPES.map((type) => (
            <button
              key={type.id}
              onClick={() => setSelectedType(type.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedType === type.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Facility Results Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Searching registry…</div>
      ) : facilities.length === 0 ? (
        <Card className="p-8 text-center border-border/60">
          <Compass className="h-8 w-8 text-muted-foreground mx-auto" />
          <h3 className="font-bold text-sm mt-2">No facilities match your search criteria</h3>
          <p className="text-xs text-muted-foreground mt-1">Try clearing filters or searching for another term.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {facilities.map((f) => (
            <Card key={f.hfr_id} className="border-border/60 bg-card/80 hover:border-teal-500/40 transition">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">{f.facility_name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[11px] border-teal-500/30 bg-teal-500/10 text-teal-600 dark:text-teal-400">
                        {f.facility_type}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground font-medium">HFR: {f.hfr_id}</span>
                    </div>
                  </div>

                  {f.is_demo_data ? (
                    <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] uppercase tracking-wider font-bold">
                      DEMO DATA
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] flex items-center gap-1 font-bold">
                      <CheckCircle2 className="h-3 w-3" />
                      VERIFIED
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                {f.address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-teal-500 shrink-0 mt-0.5" />
                    <span>{f.address}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-foreground font-medium">
                  <span className="text-muted-foreground">Location:</span> {f.district}, {f.state}
                </div>
                {f.contact_number && (
                  <div className="flex items-center gap-2 text-foreground">
                    <Phone className="h-3.5 w-3.5 text-teal-500 shrink-0" />
                    <span>{f.contact_number}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
