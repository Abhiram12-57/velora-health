"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Unlink,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAbhaStatus, initAbhaLink, unlinkAbha, verifyAbhaLink } from "@/lib/api/abdm";
import type { AbhaStatus } from "@/types/abdm";

export default function AbhaConnectionPage() {
  const [status, setStatus] = useState<AbhaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Connect Modal / Flow State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [step, setStep] = useState<"INPUT" | "OTP" | "SUCCESS">("INPUT");
  const [authMethod, setAuthMethod] = useState("MOBILE_OTP");
  const [identifierValue, setIdentifierValue] = useState("");
  const [preferredAddress, setPreferredAddress] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [otpValue, setOtpValue] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAbhaStatus();
      setStatus(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load ABHA connection status");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleInitLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifierValue.trim()) {
      setActionError("Please provide a valid Mobile number, Aadhaar number, or ABHA ID");
      return;
    }

    try {
      setActionLoading(true);
      setActionError(null);
      const res = await initAbhaLink(authMethod, identifierValue.trim());
      setTransactionId(res.transaction_id);
      setStep("OTP");
    } catch (err: any) {
      setActionError(err?.message || "Failed to initiate ABHA verification");
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpValue.trim()) {
      setActionError("Please enter the 6-digit OTP");
      return;
    }

    try {
      setActionLoading(true);
      setActionError(null);
      await verifyAbhaLink(transactionId, otpValue.trim(), preferredAddress.trim() || undefined);
      setStep("SUCCESS");
      await fetchStatus();
    } catch (err: any) {
      setActionError(err?.message || "OTP verification failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlink = async () => {
    if (!window.confirm("Are you sure you want to disconnect your ABHA account?")) {
      return;
    }
    try {
      setLoading(true);
      await unlinkAbha();
      await fetchStatus();
    } catch (err: any) {
      setError(err?.message || "Failed to disconnect ABHA");
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setIsModalOpen(false);
    setStep("INPUT");
    setIdentifierValue("");
    setPreferredAddress("");
    setOtpValue("");
    setActionError(null);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* Back button */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
          <Link href="/dashboard/abdm">
            <ArrowLeft className="h-4 w-4" />
            Back to ABDM Hub
          </Link>
        </Button>
      </div>

      {/* Mandatory Voluntary Notice */}
      <div className="rounded-2xl border border-teal-500/30 bg-teal-500/5 p-4 text-xs leading-relaxed text-teal-800 dark:text-teal-300 flex items-start gap-3">
        <Info className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400 mt-0.5" />
        <div>
          <span className="font-bold">Voluntary Participation Guarantee:</span> Under the National Health Authority (NHA)
          guidelines, creating or linking an Ayushman Bharat Health Account (ABHA) with Velora Health is <strong>completely voluntary</strong>.
          You can use all Velora clinical, appointment, and document management features even if you choose not to connect an ABHA.
        </div>
      </div>

      {/* Connection State Card */}
      {loading ? (
        <Card className="border-border/60 p-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-500 mx-auto" />
          <p className="mt-4 text-sm text-muted-foreground">Checking ABHA status with gateway…</p>
        </Card>
      ) : status?.is_connected ? (
        /* ABHA CONNECTED STATE */
        <Card className="border-teal-500/40 bg-gradient-to-br from-card via-card to-teal-950/10 shadow-xl">
          <CardHeader className="border-b border-border/50 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl font-bold">ABHA Connected</CardTitle>
                    <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs">
                      Active
                    </Badge>
                  </div>
                  <CardDescription className="text-xs mt-1">
                    Your digital health identity is synchronized with Velora Health.
                  </CardDescription>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleUnlink}
                className="text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <Unlink className="h-4 w-4 mr-2" />
                Disconnect ABHA
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* ABHA Number */}
              <div className="rounded-xl border border-border/60 bg-muted/40 p-4 space-y-1">
                <div className="text-xs text-muted-foreground font-medium">ABHA Number (14 Digits)</div>
                <div className="font-mono text-base font-bold text-foreground tracking-wider">
                  {status.abha_number || "91-XXXX-XXXX-1234"}
                </div>
                <div className="text-[11px] text-muted-foreground">Masked for privacy & security</div>
              </div>

              {/* ABHA Address */}
              <div className="rounded-xl border border-border/60 bg-muted/40 p-4 space-y-1">
                <div className="text-xs text-muted-foreground font-medium">ABHA Address (PHR Handle)</div>
                <div className="font-mono text-base font-bold text-teal-600 dark:text-teal-400">
                  {status.abha_address || "patient@sbx"}
                </div>
                <div className="text-[11px] text-muted-foreground">Used for receiving records & consent requests</div>
              </div>
            </div>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/50 pt-4 text-xs text-muted-foreground">
              <div>
                Last Synchronized:{" "}
                <span className="font-medium text-foreground">
                  {status.last_synced_at ? new Date(status.last_synced_at).toLocaleString() : "Just now"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="ghost" className="h-8 text-xs text-teal-500 hover:text-teal-400">
                  <Link href="/dashboard/abdm/timeline">
                    View Linked Records
                    <ExternalLink className="h-3 w-3 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* ABHA NOT CONNECTED STATE */
        <Card className="border-border/60 bg-card/90 shadow-xl overflow-hidden">
          <div className="p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                  <Shield className="h-3.5 w-3.5" />
                  ABHA Not Connected
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Connect Your Ayushman Bharat Health Account</h2>
                <p className="text-sm text-muted-foreground max-w-xl">
                  Connect an existing ABHA or create an interoperable health ID to link your medical records
                  across registered Indian hospitals, clinics, and diagnostic labs.
                </p>
              </div>

              <Button
                onClick={() => setIsModalOpen(true)}
                className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold shadow-lg shadow-teal-500/20 shrink-0"
              >
                <ShieldCheck className="h-4 w-4 mr-2" />
                Connect ABHA
              </Button>
            </div>

            {/* Benefits Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border/60 pt-6">
              <div className="space-y-1.5">
                <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  Portable Health Records
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Access past lab reports, diagnoses, and prescriptions issued by any ABDM-connected facility.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  Consent-Based Privacy
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  You decide who accesses your data, for what medical purpose, and for exactly how long.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  Paperless Consultations
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Share records digitally with specialists without having to carry physical diagnostic files.
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Interactive Modal for Connecting ABHA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-lg border-border/80 shadow-2xl bg-card">
            <CardHeader>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-500" />
                {step === "INPUT" && "Connect ABHA Profile"}
                {step === "OTP" && "Enter Verification OTP"}
                {step === "SUCCESS" && "ABHA Connected Successfully"}
              </CardTitle>
              <CardDescription className="text-xs">
                {step === "INPUT" && "Verify your identity using Aadhaar or Mobile OTP per ABDM protocols."}
                {step === "OTP" && "A verification code was dispatched to your mobile number."}
                {step === "SUCCESS" && "Your ABHA account is now linked to Velora Health."}
              </CardDescription>
            </CardHeader>

            <CardContent>
              {actionError && (
                <div className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {actionError}
                </div>
              )}

              {step === "INPUT" && (
                <form onSubmit={handleInitLink} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground">Authentication Method</label>
                    <div className="grid grid-cols-2 gap-3 mt-1.5">
                      <button
                        type="button"
                        onClick={() => setAuthMethod("MOBILE_OTP")}
                        className={`rounded-xl border p-3 text-left text-xs transition ${
                          authMethod === "MOBILE_OTP"
                            ? "border-teal-500 bg-teal-500/10 font-bold text-teal-600 dark:text-teal-400"
                            : "border-border hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        <Smartphone className="h-4 w-4 mb-1" />
                        Mobile OTP
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthMethod("AADHAAR_OTP")}
                        className={`rounded-xl border p-3 text-left text-xs transition ${
                          authMethod === "AADHAAR_OTP"
                            ? "border-teal-500 bg-teal-500/10 font-bold text-teal-600 dark:text-teal-400"
                            : "border-border hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        <Shield className="h-4 w-4 mb-1" />
                        Aadhaar OTP
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">
                      {authMethod === "MOBILE_OTP" ? "Mobile Number" : "Aadhaar Number / ABHA ID"}
                    </label>
                    <input
                      type="text"
                      value={identifierValue}
                      onChange={(e) => setIdentifierValue(e.target.value)}
                      placeholder={authMethod === "MOBILE_OTP" ? "+91 98765 43210" : "XXXX XXXX XXXX"}
                      className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-teal-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">
                      Preferred ABHA Address Handle (Optional)
                    </label>
                    <div className="flex items-center mt-1.5 rounded-xl border border-input bg-background overflow-hidden px-3">
                      <input
                        type="text"
                        value={preferredAddress}
                        onChange={(e) => setPreferredAddress(e.target.value)}
                        placeholder="yourname"
                        className="w-full bg-transparent py-2 text-sm outline-none"
                      />
                      <span className="text-xs font-mono text-muted-foreground">@sbx</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-xl">
                    Note: In ABDM Sandbox mode, entering any mobile or test number will trigger simulated OTP verification.
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button type="button" variant="ghost" onClick={resetModal} disabled={actionLoading}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={actionLoading} className="bg-teal-500 text-slate-950 hover:bg-teal-400">
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Send OTP
                    </Button>
                  </div>
                </form>
              )}

              {step === "OTP" && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs text-teal-700 dark:text-teal-300">
                    💡 <strong>Sandbox Tip:</strong> Use OTP <strong>123456</strong> for testing.
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Enter 6-Digit OTP</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpValue}
                      onChange={(e) => setOtpValue(e.target.value)}
                      placeholder="123456"
                      className="mt-1.5 w-full text-center font-mono tracking-widest text-lg font-bold rounded-xl border border-input bg-background px-3 py-2.5 outline-none focus:border-teal-500"
                      required
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button type="button" variant="ghost" onClick={() => setStep("INPUT")} disabled={actionLoading}>
                      Back
                    </Button>
                    <Button type="submit" disabled={actionLoading} className="bg-teal-500 text-slate-950 hover:bg-teal-400">
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Verify & Link
                    </Button>
                  </div>
                </form>
              )}

              {step === "SUCCESS" && (
                <div className="text-center py-6 space-y-4">
                  <div className="h-16 w-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-foreground">ABHA Connected</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your ABHA account has been successfully linked to Velora Health.
                    </p>
                  </div>
                  <Button onClick={resetModal} className="w-full bg-teal-500 text-slate-950 hover:bg-teal-400">
                    Done
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
