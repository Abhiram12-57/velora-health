"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  FileBadge,
  GraduationCap,
  Search,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { searchHPRProfessionals } from "@/lib/api/abdm";
import type { HPRProfessional } from "@/types/abdm";

const SYSTEMS_OF_MEDICINE = [
  { id: "all", label: "All Systems" },
  { id: "Allopathy", label: "Modern Medicine (Allopathy)" },
  { id: "Ayurveda", label: "Ayurveda" },
  { id: "Dental", label: "Dental Surgery" },
  { id: "Homeopathy", label: "Homeopathy" },
  { id: "Unani", label: "Unani" },
];

export default function ProfessionalsDiscoveryPage() {
  const [doctors, setDoctors] = useState<HPRProfessional[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSystem, setSelectedSystem] = useState("all");
  const [regNumber, setRegNumber] = useState("");

  const handleSearch = async () => {
    try {
      setLoading(true);
      const results = await searchHPRProfessionals({
        q: searchQuery,
        system: selectedSystem,
        reg_no: regNumber || undefined,
      });
      setDoctors(results);
    } catch (err) {
      console.error("Failed to search doctors", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [selectedSystem]);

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
          <Stethoscope className="h-3.5 w-3.5 text-teal-500" />
          Healthcare Professionals Registry (HPR)
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Healthcare Professionals Registry</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search and verify clinicians registered with state medical councils and the National Healthcare Professionals Registry.
        </p>
      </div>

      {/* Registry Distinction Alert */}
      <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4 text-xs leading-relaxed text-purple-900 dark:text-purple-300 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-purple-500 mt-0.5" />
        <div>
          <span className="font-bold">Registry Distinction Notice:</span> Records shown here originate from the National
          Healthcare Professionals Registry (HPR) abstraction layer. They are distinct from internal Velora Health staff and clinicians.
          In Sandbox mode, records are verified structural fixtures flagged as <strong>DEMO DATA</strong>.
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-6 shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search clinician name or HPR ID…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-4">
            <input
              type="text"
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
              placeholder="State Medical Council Reg. No."
              className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-2">
            <Button onClick={handleSearch} className="w-full bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold">
              Search
            </Button>
          </div>
        </div>

        {/* System of Medicine Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
          {SYSTEMS_OF_MEDICINE.map((sys) => (
            <button
              key={sys.id}
              onClick={() => setSelectedSystem(sys.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedSystem === sys.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {sys.label}
            </button>
          ))}
        </div>
      </div>

      {/* Doctor Cards */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Searching registry…</div>
      ) : doctors.length === 0 ? (
        <Card className="p-8 text-center border-border/60">
          <Compass className="h-8 w-8 text-muted-foreground mx-auto" />
          <h3 className="font-bold text-sm mt-2">No professionals match your search</h3>
          <p className="text-xs text-muted-foreground mt-1">Try clearing filters or searching for another clinician.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {doctors.map((doc) => (
            <Card key={doc.hpr_id} className="border-border/60 bg-card/80 hover:border-teal-500/40 transition">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">{doc.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[11px] border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400">
                        {doc.system_of_medicine}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground font-medium">HPR: {doc.hpr_id}</span>
                    </div>
                  </div>

                  {doc.is_demo_data ? (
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
                <div className="flex items-start gap-2">
                  <GraduationCap className="h-3.5 w-3.5 text-purple-500 shrink-0 mt-0.5" />
                  <span className="text-foreground font-medium">{doc.qualifications || "Registered Practitioner"}</span>
                </div>

                <div className="flex items-center gap-2">
                  <FileBadge className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                  <span>State Registration: <strong className="text-foreground">{doc.registration_number}</strong></span>
                </div>

                {doc.facility_hfr_id && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-teal-500 shrink-0" />
                    <span>Associated HFR Facility: <span className="font-mono text-foreground font-semibold">{doc.facility_hfr_id}</span></span>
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
