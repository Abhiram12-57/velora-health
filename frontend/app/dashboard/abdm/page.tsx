"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Globe2,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getABDMStatus } from "@/lib/api/abdm";
import type { ABDMStatus } from "@/types/abdm";

export default function ABDMHubPage() {
  const [statusData, setStatusData] = useState<ABDMStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getABDMStatus();
      setStatusData(data);
    } catch (err: any) {
      setError(err?.message || "Unable to retrieve ABDM status");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900/90 to-teal-950/40 p-8 shadow-2xl backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1 text-xs font-semibold text-teal-300">
              <Globe2 className="h-3.5 w-3.5 animate-pulse text-teal-400" />
              National Digital Health Ecosystem • Ayushman Bharat Digital Mission (ABDM)
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
              ABDM Integration Hub
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Velora Health is architecturally aligned with India&apos;s ABDM standards. Connect your ABHA,
              manage consent, discover registered healthcare facilities and professionals, and securely view
              your unified health timeline.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStatus}
              disabled={loading}
              className="border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700/80"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh Status
            </Button>
            <Button asChild size="sm" className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold shadow-lg shadow-teal-500/20">
              <Link href="/dashboard/abdm/abha">
                <ShieldCheck className="h-4 w-4 mr-2" />
                Manage ABHA
              </Link>
            </Button>
          </div>
        </div>

        {/* Status Indicators Bar */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800/80 pt-6">
          <div>
            <div className="text-xs text-slate-400 font-medium">Gateway Mode</div>
            <div className="mt-1 flex items-center gap-2">
              <Badge
                variant="outline"
                className="capitalize font-bold border-teal-500/40 bg-teal-500/10 text-teal-300"
              >
                {statusData?.mode || "Sandbox"}
              </Badge>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Connection State</div>
            <div className="mt-1 flex items-center gap-2 font-semibold text-sm text-slate-200">
              {statusData?.is_configured ? (
                <span className="flex items-center text-emerald-400 gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Gateway Connected
                </span>
              ) : (
                <span className="flex items-center text-amber-300 gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Sandbox-Ready Simulation
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Certification Readiness</div>
            <div className="mt-1">
              <Badge variant="secondary" className="bg-slate-800 text-amber-300 border border-amber-500/30">
                {statusData?.certification_status || "Not Certified"}
              </Badge>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Consent Manager (CM)</div>
            <div className="mt-1 text-sm font-mono text-slate-300">
              {statusData?.cm_id || "sbx"}
            </div>
          </div>
        </div>
      </div>

      {/* Certification & Compliance Disclosure */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-700 dark:text-amber-300 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
        <div>
          <span className="font-bold">Official Compliance Notice:</span> Velora Health supports official ABDM v3 Gateway protocols
          for voluntary ABHA linking, consent artefacts, FHIR standard data exchange, and registry discovery. Certification status
          is currently <strong>&ldquo;Not Certified&rdquo;</strong> as official NHA Sandbox onboarding is pending credential issuance.
          No official government certification is claimed.
        </div>
      </div>

      {/* Primary ABDM Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* ABHA Connection Card */}
        <Card className="border-border/60 bg-card/80 backdrop-blur-sm hover:border-teal-500/50 transition duration-300 flex flex-col justify-between">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-2">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg font-bold">ABHA (Health Account)</CardTitle>
            <CardDescription className="text-xs">
              Link your 14-digit Ayushman Bharat Health Account and personalized ABHA address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-xl">
              Voluntary patient identity, OTP verification, and profile synchronization under ABDM M1 milestones.
            </div>
            <Button asChild className="w-full" variant="outline">
              <Link href="/dashboard/abdm/abha">
                Open ABHA Settings
                <ExternalLink className="h-3.5 w-3.5 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Privacy & Consent Card */}
        <Card className="border-border/60 bg-card/80 backdrop-blur-sm hover:border-teal-500/50 transition duration-300 flex flex-col justify-between">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-2">
              <Lock className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg font-bold">Privacy & Consent</CardTitle>
            <CardDescription className="text-xs">
              Review and authorize external doctors or hospitals requesting access to your health records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-xl">
              Granular record category approval, time-bound durations (24h, 48h, 7d), instant revocation, and audit trails.
            </div>
            <Button asChild className="w-full" variant="outline">
              <Link href="/dashboard/abdm/consent">
                Manage Consents
                <ExternalLink className="h-3.5 w-3.5 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Unified Health Timeline Card */}
        <Card className="border-border/60 bg-card/80 backdrop-blur-sm hover:border-teal-500/50 transition duration-300 flex flex-col justify-between">
          <CardHeader>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-2">
              <Activity className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg font-bold">Unified Health Timeline</CardTitle>
            <CardDescription className="text-xs">
              Seamlessly merged timeline of Velora consultations and ABDM-linked external clinical records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-xl">
              Every imported external record maintains strict provenance and source facility attribution.
            </div>
            <Button asChild className="w-full" variant="outline">
              <Link href="/dashboard/abdm/timeline">
                View Unified Timeline
                <ExternalLink className="h-3.5 w-3.5 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Registries & Interoperability Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* HFR Card */}
        <Card className="border-border/60 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Health Facility Registry (HFR)</CardTitle>
                  <CardDescription className="text-xs">
                    Discover verified hospitals, clinics, diagnostic centers, and pharmacies across India.
                  </CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="text-xs font-mono">Registry</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Search by state, district, or facility type. In development mode without active registry keys,
              demonstration records are clearly flagged as <strong>DEMO DATA</strong>.
            </p>
            <Button asChild variant="secondary" size="sm" className="w-full">
              <Link href="/dashboard/abdm/facilities">
                <Search className="h-3.5 w-3.5 mr-2" />
                Find Healthcare Facilities
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* HPR Card */}
        <Card className="border-border/60 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Healthcare Professionals Registry (HPR)</CardTitle>
                  <CardDescription className="text-xs">
                    Discover clinicians verified across state medical councils and systems of medicine.
                  </CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="text-xs font-mono">Registry</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Filter by system of medicine (Allopathy, Ayurveda, Dental, Homeopathy). Clear UI separation
              distinguishes government registries from Velora clinic clinicians.
            </p>
            <Button asChild variant="secondary" size="sm" className="w-full">
              <Link href="/dashboard/abdm/professionals">
                <Search className="h-3.5 w-3.5 mr-2" />
                Find Registered Doctors
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* ABDM Milestones Checklist */}
      <Card className="border-border/60 bg-card/80">
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-teal-500" />
            ABDM Milestone Implementation Status
          </CardTitle>
          <CardDescription className="text-xs">
            Architectural tracking against official ABDM certification milestone criteria.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border/50 p-4 bg-muted/30">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-foreground">Milestone 1 (M1)</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-1 font-bold text-sm text-foreground">Identity & ABHA</div>
              <p className="mt-1 text-xs text-muted-foreground">
                ABHA address verification, OTP generation, and voluntary profile linking.
              </p>
            </div>

            <div className="rounded-xl border border-border/50 p-4 bg-muted/30">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-foreground">Milestone 2 (M2)</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-1 font-bold text-sm text-foreground">Health Information Provider</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Synchronous v3 care-context discovery and NRCeS FHIR canonical bundle exports.
              </p>
            </div>

            <div className="rounded-xl border border-border/50 p-4 bg-muted/30">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-foreground">Milestone 3 (M3)</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-1 font-bold text-sm text-foreground">Health Information User</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Consent-driven external health record exchange with immutable provenance.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
