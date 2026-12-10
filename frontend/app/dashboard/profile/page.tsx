"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import { createPatientProfile, updatePatientProfile } from "@/lib/api/patient";
import { EmergencyPassCard } from "@/components/patient/EmergencyPassCard";
import { Activity, AlertCircle, CheckCircle2, Edit3, HeartPulse, Plus, ShieldCheck, Sparkles, User, UserCheck, UserCircle2, X } from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS = ["Male", "Female", "Non-Binary", "Prefer Not To Say"];

export default function ProfilePage() {
  const { user } = useAuth();
  const { data: patientProfile, loading, reload } = usePatientProfile();

  const [isEditing, setIsEditing] = useState(false);

  // Form State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("1995-01-01");
  const [gender, setGender] = useState("Male");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [allergyInput, setAllergyInput] = useState("");
  const [allergiesList, setAllergiesList] = useState<string[]>([]);
  const [conditionInput, setConditionInput] = useState("");
  const [conditionsList, setConditionsList] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (patientProfile) {
      const parts = (patientProfile.fullName || user?.full_name || "").split(" ");
      setFirstName(parts[0] || "");
      setLastName(parts.slice(1).join(" ") || "");
      setPhone(patientProfile.phone || "");
      setDob(patientProfile.dateOfBirth ? String(patientProfile.dateOfBirth).slice(0, 10) : "1995-01-01");
      setBloodGroup(patientProfile.bloodType || "O+");
      setEmergencyContact(patientProfile.emergencyContact || "");
      setAllergiesList(patientProfile.allergies || []);
    } else if (user) {
      const parts = (user.full_name || "").split(" ");
      setFirstName(parts[0] || "");
      setLastName(parts.slice(1).join(" ") || "");
    }
  }, [patientProfile, user]);

  function handleAddAllergy() {
    const val = allergyInput.trim();
    if (val && !allergiesList.includes(val)) {
      setAllergiesList([...allergiesList, val]);
      setAllergyInput("");
    }
  }

  function handleRemoveAllergy(index: number) {
    setAllergiesList(allergiesList.filter((_, i) => i !== index));
  }

  function handleAddCondition() {
    const val = conditionInput.trim();
    if (val && !conditionsList.includes(val)) {
      setConditionsList([...conditionsList, val]);
      setConditionInput("");
    }
  }

  function handleRemoveCondition(index: number) {
    setConditionsList(conditionsList.filter((_, i) => i !== index));
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const payload = {
      first_name: firstName.trim() || user?.full_name?.split(" ")[0] || "User",
      last_name: lastName.trim() || user?.full_name?.split(" ").slice(1).join(" ") || "Patient",
      date_of_birth: dob,
      gender,
      blood_group: bloodGroup,
      phone: phone.trim(),
      emergency_contact_name: emergencyContact.trim() || undefined,
      allergies: allergiesList.length > 0 ? allergiesList.join(", ") : undefined,
    };

    try {
      if (patientProfile) {
        await updatePatientProfile(payload);
      } else {
        await createPatientProfile(payload);
      }
      setSaveSuccess(true);
      setIsEditing(false);
      if (reload) await reload();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : "Unable to save profile changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Edit Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Profile & Health Customization</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your personal clinical profile, emergency contacts, chronic conditions, and allergy registries.
          </p>
        </div>
        <Button
          onClick={() => {
            setIsEditing(!isEditing);
            setSaveError(null);
            setSaveSuccess(false);
          }}
          className={`font-medium text-xs gap-1.5 h-9 shrink-0 ${
            isEditing
              ? "bg-muted text-foreground hover:bg-muted/80"
              : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          }`}
        >
          {isEditing ? (
            <>
              <X className="h-4 w-4" />
              Cancel Editing
            </>
          ) : (
            <>
              <Edit3 className="h-4 w-4" />
              Edit Profile
            </>
          )}
        </Button>
      </div>

      {saveSuccess && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Your clinical health profile was successfully updated!</span>
        </div>
      )}

      {saveError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs font-semibold text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Column: Account Summary & Avatar Badge */}
        <div className="md:col-span-5 space-y-6">
          <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm rounded-3xl overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-primary/10 via-background to-card border-b border-border pb-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-xl font-black shadow-lg shadow-primary/20 shrink-0">
                  {user?.full_name
                    ? user.full_name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()
                    : "VH"}
                </div>
                <div className="truncate">
                  <h3 className="text-base font-bold text-foreground truncate">{user?.full_name || "Patient"}</h3>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20 uppercase tracking-wider">
                      {user?.role || "PATIENT"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Blood Type</span>
                <span className="font-bold text-foreground text-sm">{patientProfile?.bloodType || bloodGroup || "—"}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Date of Birth</span>
                <span className="font-semibold text-foreground">{patientProfile?.dateOfBirth || dob || "—"}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Contact Phone</span>
                <span className="font-semibold text-foreground">{patientProfile?.phone || phone || "—"}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Emergency Contact</span>
                <span className="font-semibold text-foreground truncate max-w-[140px]">{patientProfile?.emergencyContact || emergencyContact || "None"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Emergency ID Card */}
          <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 to-teal-500/10 p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              <span>Digital Health ID</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Your emergency profile is accessible to verified Velora Health clinicians during scheduled appointments and urgent care triage.
            </p>
          </div>
        </div>

        {/* Right Column: Interactive Profile Editor / Detailed View */}
        <div className="md:col-span-7">
          <Card className="border-border bg-card/80 backdrop-blur-sm shadow-sm rounded-3xl">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <HeartPulse className="h-5 w-5" />
                <CardTitle className="text-base font-bold">
                  {isEditing ? "Edit Clinical Profile" : "Clinical Health Overview"}
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                {isEditing
                  ? "Update your medical demographic details, emergency contacts, and active allergy list."
                  : "Review your verified medical registration details recorded in the Velora Health system."}
              </CardDescription>
            </CardHeader>

            <CardContent>
              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="firstName" className="text-xs font-semibold">First Name</Label>
                      <Input
                        id="firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First Name"
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lastName" className="text-xs font-semibold">Last Name</Label>
                      <Input
                        id="lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Last Name"
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-xs font-semibold">Phone Number</Label>
                      <Input
                        id="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +1 555 123 4567"
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dob" className="text-xs font-semibold">Date of Birth</Label>
                      <Input
                        id="dob"
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="gender" className="text-xs font-semibold">Gender</Label>
                      <select
                        id="gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary h-9"
                      >
                        {GENDERS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="bloodGroup" className="text-xs font-semibold">Blood Group</Label>
                      <select
                        id="bloodGroup"
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary h-9"
                      >
                        {BLOOD_GROUPS.map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="emergency" className="text-xs font-semibold">Emergency Contact (Name & Phone)</Label>
                    <Input
                      id="emergency"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="e.g. John Doe (+1 555 987 6543)"
                      className="h-9 text-xs"
                    />
                  </div>

                  {/* Interactive Allergies Customizer */}
                  <div className="space-y-2 pt-2 border-t border-border">
                    <Label className="text-xs font-semibold">Known Allergies</Label>
                    <div className="flex gap-2">
                      <Input
                        value={allergyInput}
                        onChange={(e) => setAllergyInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddAllergy())}
                        placeholder="Add allergy (e.g. Penicillin, Peanuts)"
                        className="h-9 text-xs"
                      />
                      <Button
                        type="button"
                        onClick={handleAddAllergy}
                        variant="outline"
                        size="sm"
                        className="h-9 text-xs gap-1 shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </Button>
                    </div>
                    {allergiesList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {allergiesList.map((allergy, i) => (
                          <span
                            key={allergy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-1 text-xs font-medium"
                          >
                            <span>{allergy}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAllergy(i)}
                              className="hover:text-destructive/70"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic">No allergies recorded.</p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(false)}
                      disabled={saving}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={saving}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold"
                    >
                      {saving ? "Saving Changes..." : "Save Clinical Profile"}
                    </Button>
                  </div>
                </form>
              ) : (
                /* Read-Only Overview Display */
                <div className="space-y-5 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1">
                      <span className="text-muted-foreground font-medium">Full Name</span>
                      <p className="font-bold text-foreground text-sm">{patientProfile?.fullName || user?.full_name || "—"}</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1">
                      <span className="text-muted-foreground font-medium">Blood Group</span>
                      <p className="font-bold text-foreground text-sm">{patientProfile?.bloodType || "O+"}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1">
                      <span className="text-muted-foreground font-medium">Contact Phone</span>
                      <p className="font-semibold text-foreground text-sm">{patientProfile?.phone || "—"}</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1">
                      <span className="text-muted-foreground font-medium">Date of Birth</span>
                      <p className="font-semibold text-foreground text-sm">{patientProfile?.dateOfBirth || "—"}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-1">
                    <span className="text-muted-foreground font-medium">Emergency Contact</span>
                    <p className="font-semibold text-foreground text-sm">{patientProfile?.emergencyContact || "No emergency contact specified"}</p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card/60 p-3.5 space-y-2">
                    <span className="text-muted-foreground font-medium">Known Allergies</span>
                    {allergiesList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {allergiesList.map((allergy) => (
                          <span
                            key={allergy}
                            className="inline-flex items-center gap-1 rounded-md bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-0.5 text-xs font-semibold"
                          >
                            <span>{allergy}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="font-semibold text-foreground">None reported</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <Button
                      onClick={() => setIsEditing(true)}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Profile Details
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Digital Emergency Medical ID Card Pass */}
      <EmergencyPassCard />
    </div>
  );
}
