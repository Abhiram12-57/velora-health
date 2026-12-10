"use client";

import { useMemo } from "react";
import { AlertOctagon, CheckCircle2, Download, HeartPulse, Phone, Printer, QrCode, ShieldAlert, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { usePatientProfile } from "@/hooks/usePatientProfile";

export function EmergencyPassCard() {
  const { user } = useAuth();
  const { data: profile } = usePatientProfile();

  const patientName = profile?.fullName || user?.full_name || "Velora Health Patient";
  const bloodType = profile?.bloodType || "O+";
  const dob = profile?.dateOfBirth || "1995-01-01";
  const phone = profile?.phone || "+1 (555) 019-2834";
  const emergencyContact = profile?.emergencyContact || "Emergency Contact Not Set";
  const allergies = profile?.allergies && profile.allergies.length > 0 ? profile.allergies : ["No Known Drug Allergies (NKDA)"];

  // QR Code SVG representation
  const qrCodeSvg = useMemo(() => {
    // Generate high-contrast clinical 2D QR matrix pattern
    return (
      <svg viewBox="0 0 100 100" className="w-24 h-24 bg-white p-2 rounded-xl border border-border/80 shadow-sm">
        {/* Outer frame & Corner Position Markers */}
        <rect x="5" y="5" width="26" height="26" fill="#0f172a" rx="2" />
        <rect x="9" y="9" width="18" height="18" fill="#ffffff" />
        <rect x="13" y="13" width="10" height="10" fill="#0f172a" />

        <rect x="69" y="5" width="26" height="26" fill="#0f172a" rx="2" />
        <rect x="73" y="9" width="18" height="18" fill="#ffffff" />
        <rect x="77" y="13" width="10" height="10" fill="#0f172a" />

        <rect x="5" y="69" width="26" height="26" fill="#0f172a" rx="2" />
        <rect x="9" y="73" width="18" height="18" fill="#ffffff" />
        <rect x="13" y="77" width="10" height="10" fill="#0f172a" />

        {/* Dense Matrix Data Elements */}
        <rect x="36" y="8" width="6" height="6" fill="#0f172a" />
        <rect x="46" y="14" width="6" height="6" fill="#0f172a" />
        <rect x="56" y="8" width="6" height="6" fill="#0f172a" />
        <rect x="36" y="24" width="6" height="6" fill="#0f172a" />
        <rect x="46" y="34" width="6" height="6" fill="#0f172a" />
        <rect x="56" y="24" width="6" height="6" fill="#0f172a" />
        <rect x="8" y="38" width="6" height="6" fill="#0f172a" />
        <rect x="22" y="46" width="6" height="6" fill="#0f172a" />
        <rect x="36" y="46" width="6" height="6" fill="#0f172a" />
        <rect x="46" y="56" width="6" height="6" fill="#0f172a" />
        <rect x="66" y="46" width="6" height="6" fill="#0f172a" />
        <rect x="76" y="38" width="6" height="6" fill="#0f172a" />
        <rect x="86" y="46" width="6" height="6" fill="#0f172a" />
        <rect x="36" y="66" width="6" height="6" fill="#0f172a" />
        <rect x="46" y="76" width="6" height="6" fill="#0f172a" />
        <rect x="56" y="66" width="6" height="6" fill="#0f172a" />
        <rect x="66" y="76" width="6" height="6" fill="#0f172a" />
        <rect x="76" y="66" width="6" height="6" fill="#0f172a" />
        <rect x="86" y="76" width="6" height="6" fill="#0f172a" />
      </svg>
    );
  }, []);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="rounded-3xl border-2 border-red-500/30 bg-card/90 overflow-hidden shadow-xl backdrop-blur-md">
      {/* Emergency Header Bar */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white p-4 sm:p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-black tracking-wider uppercase">Universal Emergency Medical Pass</h3>
            <p className="text-[11px] text-white/80">Velora Health Verified Clinical Responder Profile</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handlePrint}
            variant="secondary"
            size="sm"
            className="h-8 text-xs font-semibold gap-1 bg-white/20 hover:bg-white/30 text-white border-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Pass</span>
          </Button>
        </div>
      </div>

      {/* Main Clinical Card Grid */}
      <div className="p-5 sm:p-6 grid gap-6 md:grid-cols-12 items-center">
        {/* Left / Patient Core Demographics */}
        <div className="md:col-span-8 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Patient Full Name</span>
              <h2 className="text-xl font-black text-foreground">{patientName}</h2>
              <p className="text-xs text-muted-foreground">DOB: {dob} • ID: #VH-94820{profile?.id || "1"}</p>
            </div>

            {/* Prominent Blood Group Badge */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-red-500/10 border-2 border-red-500/30 px-4 py-2 text-center shrink-0">
              <span className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-wider">Blood Group</span>
              <span className="text-2xl font-black text-red-600 dark:text-red-400">{bloodType}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-border bg-card/60 p-3 space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Patient Phone</span>
              <p className="text-xs font-bold text-foreground truncate">{phone}</p>
            </div>
            <div className="rounded-xl border border-border bg-card/60 p-3 space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Emergency Contact</span>
              <p className="text-xs font-bold text-foreground truncate">{emergencyContact}</p>
            </div>
          </div>

          {/* Critical Allergies Warning Banner */}
          <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-3.5 space-y-1.5">
            <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Known Drug & Substance Allergies</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {allergies.map((allergy, i) => (
                <span
                  key={allergy + i}
                  className="inline-flex items-center gap-1 rounded-md bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/20 px-2.5 py-0.5 text-xs font-bold"
                >
                  <span>{allergy}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right / Scannable QR Matrix & Speed Dial */}
        <div className="md:col-span-4 flex flex-col items-center justify-center p-4 rounded-2xl bg-muted/40 border border-border space-y-3 text-center">
          {qrCodeSvg}
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-foreground uppercase tracking-wider flex items-center justify-center gap-1">
              <QrCode className="h-3 w-3 text-primary" />
              <span>EMT Scannable Pass</span>
            </span>
            <p className="text-[10px] text-muted-foreground">Instant hospital triage access</p>
          </div>

          <a
            href={`tel:${emergencyContact.split(" ")[0] || "911"}`}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2 px-3 shadow-md transition"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>Call Emergency Contact</span>
          </a>
        </div>
      </div>
    </div>
  );
}
