"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  FileText,
  History,
  Lock,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { denyConsent, grantConsent, listConsentRequests, revokeConsent } from "@/lib/api/abdm";
import type { ConsentRequest } from "@/types/abdm";

const AVAILABLE_RECORD_CATEGORIES = [
  { id: "Prescription", label: "Prescriptions & Medications", desc: "Digital medication orders and dosages" },
  { id: "DiagnosticReport", label: "Diagnostic & Lab Reports", desc: "Blood tests, pathology, and biomarker results" },
  { id: "OPConsultation", label: "Outpatient Consultation Notes", desc: "Doctor notes, diagnoses, and treatment plans" },
  { id: "DischargeSummary", label: "Discharge Summaries", desc: "Hospitalization summaries and post-op care" },
  { id: "ImmunizationRecord", label: "Immunization Records", desc: "Vaccination history" },
];

export default function ConsentManagementPage() {
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"PENDING" | "GRANTED" | "HISTORY">("PENDING");
  const [error, setError] = useState<string | null>(null);

  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ConsentRequest | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [duration, setDuration] = useState("48_HOURS");
  const [customDate, setCustomDate] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listConsentRequests();
      setRequests(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load consent requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const openReviewModal = (req: ConsentRequest) => {
    setSelectedRequest(req);
    setSelectedCategories(req.categories.length > 0 ? req.categories : ["Prescription", "DiagnosticReport"]);
    setDuration(req.duration_type || "48_HOURS");
    setReviewModalOpen(true);
  };

  const handleGrant = async () => {
    if (!selectedRequest) return;
    if (selectedCategories.length === 0) {
      alert("Please select at least one record category to share.");
      return;
    }

    try {
      setActionLoading(true);
      await grantConsent(
        selectedRequest.consent_request_id,
        selectedCategories,
        duration,
        duration === "CUSTOM" && customDate ? new Date(customDate).toISOString() : undefined
      );
      setReviewModalOpen(false);
      await fetchRequests();
    } catch (err: any) {
      alert(err?.message || "Failed to grant consent");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeny = async (requestId: string) => {
    if (!window.confirm("Are you sure you want to deny this consent request?")) return;
    try {
      setLoading(true);
      await denyConsent(requestId, "Patient declined request");
      await fetchRequests();
    } catch (err: any) {
      alert(err?.message || "Failed to deny consent");
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (requestId: string) => {
    if (!window.confirm("Are you sure you want to revoke this active consent immediately? Access will be terminated.")) return;
    try {
      setLoading(true);
      await revokeConsent(requestId);
      await fetchRequests();
    } catch (err: any) {
      alert(err?.message || "Failed to revoke consent");
    } finally {
      setLoading(false);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === "REQUESTED");
  const activeConsents = requests.filter((r) => r.status === "GRANTED");
  const historyConsents = requests.filter((r) => r.status === "DENIED" || r.status === "REVOKED" || r.status === "EXPIRED");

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
            <Lock className="h-3.5 w-3.5 text-teal-500" />
            Consent Management Framework
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Privacy & Consent</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Empowering patients with granular control over who can access health data, for how long, and for what purpose.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchRequests} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh Requests
        </Button>
      </div>

      {/* Security alert */}
      <div className="rounded-2xl border border-teal-500/30 bg-teal-500/5 p-4 text-xs leading-relaxed text-teal-800 dark:text-teal-300 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-teal-500 mt-0.5" />
        <div>
          <span className="font-bold">Zero Automatic Approvals:</span> Velora Health strictly enforces patient sovereignty.
          No doctor or hospital can access your health records without your explicit, granular authorization.
          Consents automatically expire after the granted duration and can be revoked at any second.
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/60 pb-2">
        <button
          onClick={() => setActiveTab("PENDING")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "PENDING"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Clock className="h-4 w-4" />
          Pending Requests ({pendingRequests.length})
        </button>
        <button
          onClick={() => setActiveTab("GRANTED")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "GRANTED"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Active Consents ({activeConsents.length})
        </button>
        <button
          onClick={() => setActiveTab("HISTORY")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "HISTORY"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <History className="h-4 w-4" />
          Revoked & Expired ({historyConsents.length})
        </button>
      </div>

      {/* Tab Contents */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading consent records…</div>
      ) : activeTab === "PENDING" ? (
        <div className="space-y-4">
          {pendingRequests.length === 0 ? (
            <Card className="border-border/60 p-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold mt-2">No Pending Requests</h3>
              <p className="text-xs text-muted-foreground mt-1">
                You do not have any pending health record access requests from outside providers.
              </p>
            </Card>
          ) : (
            pendingRequests.map((req) => (
              <Card key={req.id} className="border-border/60 bg-card/90 shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-600 dark:text-teal-400">
                        {req.requester_type === "DOCTOR" ? <Stethoscope className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold">{req.requester_name}</CardTitle>
                        <CardDescription className="text-xs font-medium text-foreground">
                          {req.facility_name}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-500 text-xs w-fit">
                      Action Required
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/40 p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-muted-foreground block font-medium">Stated Purpose</span>
                      <span className="font-semibold text-foreground">{req.purpose_text}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block font-medium">Requested Duration</span>
                      <span className="font-semibold text-foreground">{req.duration_type.replace("_", " ")}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block font-medium">Categories</span>
                      <span className="font-semibold text-foreground">{req.categories.join(", ") || "All clinical categories"}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeny(req.consent_request_id)}
                      className="border-destructive/30 text-destructive hover:bg-destructive/10"
                    >
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Deny
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => openReviewModal(req)}
                      className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-bold"
                    >
                      <FileCheck className="h-4 w-4 mr-1.5" />
                      Review & Approve
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      ) : activeTab === "GRANTED" ? (
        <div className="space-y-4">
          {activeConsents.length === 0 ? (
            <Card className="border-border/60 p-8 text-center text-xs text-muted-foreground">
              No active consents currently in effect.
            </Card>
          ) : (
            activeConsents.map((req) => (
              <Card key={req.id} className="border-emerald-500/30 bg-card/90 shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-bold">{req.requester_name}</CardTitle>
                      <CardDescription className="text-xs text-foreground">{req.facility_name}</CardDescription>
                    </div>
                    <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs w-fit">
                      Active until {new Date(req.valid_to).toLocaleDateString()}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/40 p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-muted-foreground block">Permitted Records</span>
                      <span className="font-semibold text-foreground">{req.categories.join(", ")}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Artefact ID</span>
                      <span className="font-mono text-foreground">{req.consent_artefact_id || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Granted At</span>
                      <span className="text-foreground">{req.granted_at ? new Date(req.granted_at).toLocaleDateString() : "Active"}</span>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRevoke(req.consent_request_id)}
                      className="border-destructive/40 text-destructive hover:bg-destructive/10 text-xs"
                    >
                      Revoke Consent Immediately
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {historyConsents.length === 0 ? (
            <Card className="border-border/60 p-8 text-center text-xs text-muted-foreground">
              No historical or revoked consents.
            </Card>
          ) : (
            historyConsents.map((req) => (
              <Card key={req.id} className="border-border/40 bg-muted/20 opacity-80">
                <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-foreground text-sm">{req.requester_name}</div>
                    <div className="text-muted-foreground">{req.facility_name} • Purpose: {req.purpose_text}</div>
                  </div>
                  <Badge variant="secondary" className="capitalize text-xs">
                    {req.status.toLowerCase()}
                  </Badge>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Interactive Review Modal with Granular Selection & Duration */}
      {reviewModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-xl border-border shadow-2xl bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-teal-500" />
                Review Consent Request
              </CardTitle>
              <CardDescription className="text-xs">
                Select granular health record categories and specify duration before approving.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-5">
              {/* Requester overview */}
              <div className="rounded-xl border border-border/60 bg-muted/40 p-3.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Requesting Clinician:</span>
                  <span className="font-bold text-foreground">{selectedRequest.requester_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Hospital / Clinic:</span>
                  <span className="font-semibold text-foreground">{selectedRequest.facility_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Medical Purpose:</span>
                  <span className="font-semibold text-foreground">{selectedRequest.purpose_text}</span>
                </div>
              </div>

              {/* Granular Record Selection Checkboxes */}
              <div>
                <label className="text-xs font-bold text-foreground block mb-2">
                  Select Permitted Health Record Categories:
                </label>
                <div className="space-y-2">
                  {AVAILABLE_RECORD_CATEGORIES.map((cat) => {
                    const isChecked = selectedCategories.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition ${
                          isChecked
                            ? "border-teal-500/60 bg-teal-500/10 text-foreground"
                            : "border-border hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCategories([...selectedCategories, cat.id]);
                            } else {
                              setSelectedCategories(selectedCategories.filter((id) => id !== cat.id));
                            }
                          }}
                          className="mt-0.5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                        />
                        <div>
                          <span className="text-xs font-bold block">{cat.label}</span>
                          <span className="text-[11px] text-muted-foreground">{cat.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Duration Options */}
              <div>
                <label className="text-xs font-bold text-foreground block mb-2">
                  Consent Duration (Auto-Expiry):
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {["24_HOURS", "48_HOURS", "7_DAYS", "CUSTOM"].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDuration(dur)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        duration === dur
                          ? "border-teal-500 bg-teal-500/20 text-teal-700 dark:text-teal-300 font-bold"
                          : "border-border hover:bg-muted text-muted-foreground"
                      }`}
                    >
                      {dur === "24_HOURS" && "24 Hours"}
                      {dur === "48_HOURS" && "48 Hours"}
                      {dur === "7_DAYS" && "7 Days"}
                      {dur === "CUSTOM" && "Custom"}
                    </button>
                  ))}
                </div>
                {duration === "CUSTOM" && (
                  <div className="mt-3">
                    <label className="text-[11px] text-muted-foreground block mb-1">Select Expiry Date & Time:</label>
                    <input
                      type="datetime-local"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                <Button variant="ghost" onClick={() => setReviewModalOpen(false)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button
                  onClick={handleGrant}
                  disabled={actionLoading || selectedCategories.length === 0}
                  className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-bold"
                >
                  {actionLoading ? "Granting…" : "Grant Consent"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
