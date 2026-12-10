"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updateDoctorVerification } from "@/lib/api/admin";
import type { AdminUser } from "@/types/admin";
import { StatusBadge } from "./StatusBadge";

export function DoctorTable({ doctors, onVerificationChanged }: Readonly<{
  doctors: AdminUser[];
  onVerificationChanged: () => Promise<void>;
}>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Clinician profiles and credential review state</caption>
        <thead className="bg-muted/60">
          <tr className="border-b border-border">
            <th scope="col" className="p-3">Clinician</th>
            <th scope="col" className="p-3">Specialty</th>
            <th scope="col" className="p-3">Qualification and license</th>
            <th scope="col" className="p-3">Credential review</th>
            <th scope="col" className="p-3">Account</th>
            <th scope="col" className="p-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {doctors.map((doctor) => (
            <DoctorRow key={doctor.id} doctor={doctor} onVerificationChanged={onVerificationChanged} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DoctorRow({ doctor, onVerificationChanged }: Readonly<{
  doctor: AdminUser;
  onVerificationChanged: () => Promise<void>;
}>) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleCredentialReview() {
    if (!doctor.doctorId) return;
    const nextVerified = !doctor.verified;
    const prompt = nextVerified
      ? `Have you checked ${doctor.medicalLicenseNumber} with the official licensing authority? Only continue if you have completed that review.`
      : `Remove credential approval for ${doctor.name}? Their profile will stop appearing in appointment booking.`;
    if (!window.confirm(prompt)) return;

    setSaving(true);
    setError(null);
    try {
      await updateDoctorVerification(doctor.doctorId, nextVerified);
      await onVerificationChanged();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Unable to update credential review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr className="border-b border-border last:border-0 align-top">
      <td className="p-3">
        <div className="font-medium">{doctor.name}</div>
        <div className="text-xs text-muted-foreground">{doctor.email}</div>
        {doctor.hospitalName && <div className="text-xs text-muted-foreground">{doctor.hospitalName}</div>}
      </td>
      <td className="p-3">{doctor.specialization || "—"}</td>
      <td className="p-3">
        <div>{doctor.qualification || "—"}</div>
        <div className="text-xs text-muted-foreground">License: {doctor.medicalLicenseNumber || "Not provided"}</div>
      </td>
      <td className="p-3"><StatusBadge status={doctor.verified ? "verified" : "pending"} /></td>
      <td className="p-3"><StatusBadge status={doctor.status} /></td>
      <td className="min-w-52 p-3">
        <Button size="sm" variant={doctor.verified ? "outline" : "default"} disabled={saving || doctor.status !== "active"} onClick={() => void toggleCredentialReview()}>
          {saving ? "Saving…" : doctor.verified ? "Remove approval" : "Approve after review"}
        </Button>
        {error && <p role="alert" className="mt-2 max-w-xs text-xs text-destructive">{error}</p>}
      </td>
    </tr>
  );
}
