"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAbhaStatus, listConsentRequests } from "@/lib/api/abdm";
import type { AbhaStatus, ConsentRequest } from "@/types/abdm";

interface UserSession {
  id: number;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_used_at: string | null;
  expires_at: string;
  is_active: boolean;
}

export default function PrivacyCenterPage() {
  const [abhaStatus, setAbhaStatus] = useState<AbhaStatus | null>(null);
  const [consents, setConsents] = useState<ConsentRequest[]>([]);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  useEffect(() => {
    async function loadPrivacyData() {
      try {
        setLoading(true);
        const [abha, consentData] = await Promise.all([
          getAbhaStatus().catch(() => null),
          listConsentRequests().catch(() => []),
        ]);
        setAbhaStatus(abha);
        setConsents(consentData);

        // Fetch active sessions from BFF
        const sessRes = await fetch("/api/auth/sessions").then((r) => (r.ok ? r.json() : []));
        setSessions(sessRes);
      } catch (err) {
        console.error("Failed to load privacy data", err);
      } finally {
        setLoading(false);
      }
    }
    void loadPrivacyData();
  }, []);

  const handleRevokeSession = async (sessionId: number) => {
    if (!window.confirm("Revoke this session? The device will be logged out.")) return;
    try {
      await fetch(`/api/auth/sessions/${sessionId}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch {
      alert("Failed to revoke session");
    }
  };

  const handleDataExport = async () => {
    try {
      setExporting(true);
      const res = await fetch("/api/patients/me/export");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `velora-health-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (err) {
      alert("Unable to generate data export. Ensure you have an active patient profile.");
    } finally {
      setExporting(false);
    }
  };

  const handleDeactivateAccount = async () => {
    if (
      window.confirm(
        "Are you sure you want to deactivate your account? All active sessions will be terminated immediately."
      )
    ) {
      try {
        const res = await fetch("/api/auth/me", { method: "DELETE" });
        if (res.ok) {
          alert("Account deactivated. Redirecting to home page.");
          window.location.href = "/";
        }
      } catch {
        alert("Failed to deactivate account.");
      }
    }
  };

  const grantedConsents = consents.filter((c) => c.status === "GRANTED");
  const pendingConsents = consents.filter((c) => c.status === "REQUESTED");
  const revokedConsents = consents.filter((c) => c.status === "REVOKED");

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Privacy & Security Center</h1>
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <p className="text-xs text-muted-foreground">
            Manage your Ayushman Bharat Digital Mission (ABDM) linkage, active consent artefacts, session tokens, and data portability.
          </p>
        </div>
      </div>

      {/* Grid: ABDM & Consent */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* ABHA & Government Registry Card */}
        <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-foreground">ABHA Connection Status</h3>
            </div>
            <Badge variant="outline" className={abhaStatus?.is_connected ? "text-emerald-600 border-emerald-500/30" : "text-muted-foreground"}>
              {abhaStatus?.is_connected ? "CONNECTED" : "NOT CONNECTED"}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Your Ayushman Bharat Health Account (ABHA) establishes an interoperable identifier for longitudinal health record exchange under NHA standards. Participation is voluntary.
          </p>

          {abhaStatus?.is_connected ? (
            <div className="rounded-xl bg-muted/40 p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ABHA Number:</span>
                <span className="font-mono font-bold text-foreground">{abhaStatus.abha_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ABHA Address:</span>
                <span className="font-mono text-primary font-semibold">{abhaStatus.abha_address}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
              No ABHA linked to this patient profile.
            </div>
          )}

          <div className="pt-2">
            <Link href="/dashboard/abdm/abha">
              <Button variant="outline" size="sm" className="w-full text-xs font-semibold rounded-xl">
                Manage ABHA Connection
              </Button>
            </Link>
          </div>
        </div>

        {/* Consent Artefacts Summary Card */}
        <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Lock className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Consent-Based Data Sharing</h3>
            </div>
            <span className="text-xs font-bold text-primary tabular-nums">
              {consents.length} total
            </span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Velora Health adheres strictly to patient-mediated consent. No healthcare facility or doctor can access your external records without explicit, time-bounded authorization.
          </p>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <p className="text-base font-bold text-amber-600 dark:text-amber-400">{pendingConsents.length}</p>
              <p className="text-[10px] text-muted-foreground">Pending</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">{grantedConsents.length}</p>
              <p className="text-[10px] text-muted-foreground">Active Granted</p>
            </div>
            <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
              <p className="text-base font-bold text-muted-foreground">{revokedConsents.length}</p>
              <p className="text-[10px] text-muted-foreground">Revoked</p>
            </div>
          </div>

          <div className="pt-2">
            <Link href="/dashboard/abdm/consent">
              <Button variant="outline" size="sm" className="w-full text-xs font-semibold rounded-xl">
                View & Revoke Consents
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Active User Sessions Table */}
      <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Laptop className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Active Devices & Sessions</h3>
              <p className="text-xs text-muted-foreground">Manage authorized browser sessions and revoke tokens if unfamiliar.</p>
            </div>
          </div>
        </div>

        {sessions.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">No session records found.</p>
        ) : (
          <div className="divide-y divide-border/60">
            {sessions.map((sess) => (
              <div key={sess.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    {sess.user_agent?.toLowerCase().includes("mobile") ? (
                      <Smartphone className="h-3.5 w-3.5" />
                    ) : (
                      <Laptop className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground truncate max-w-xs sm:max-w-md">
                      {sess.user_agent || "Standard Browser"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      IP: <span className="font-mono">{sess.ip_address || "127.0.0.1"}</span> &bull; Created:{" "}
                      {new Date(sess.created_at).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {sess.is_active ? (
                    <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      Expired
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeSession(sess.id)}
                    className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1 px-2"
                  >
                    <LogOut className="h-3 w-3" />
                    <span className="hidden sm:inline">Revoke</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Export & Account Deletion */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Data Portability Card */}
        <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Download className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-foreground">Data Portability & Export</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Download your entire health archive—including clinical records, document metadata, prescription schedules, and ABDM linkages—in open JSON/FHIR format.
          </p>
          <Button
            onClick={handleDataExport}
            disabled={exporting}
            variant="outline"
            size="sm"
            className="w-full text-xs font-semibold gap-1.5 rounded-xl border-primary/40 text-primary hover:bg-primary/5"
          >
            {exporting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>{exporting ? "Generating Archive..." : "Export Full Health Record"}</span>
          </Button>
          {exportSuccess && (
            <p className="text-[11px] text-emerald-600 text-center font-medium">
              Archive downloaded successfully!
            </p>
          )}
        </div>

        {/* Account Deactivation Card */}
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400">
              <UserX className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-red-600 dark:text-red-400">Account Deactivation</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Deactivating your account will immediately terminate all active refresh sessions and restrict profile visibility. Clinical records are preserved in accordance with regulatory retention laws.
          </p>
          <Button
            onClick={handleDeactivateAccount}
            variant="destructive"
            size="sm"
            className="w-full text-xs font-semibold gap-1.5 rounded-xl"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Deactivate Account</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
