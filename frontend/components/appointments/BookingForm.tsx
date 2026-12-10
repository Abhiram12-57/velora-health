"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Hospital, Stethoscope, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bookAppointment, getAvailableTimeSlots, getDoctors, type DoctorOption } from "@/lib/api/appointments";

function tomorrowLocalDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function BookingForm({ onBooked }: Readonly<{ onBooked?: () => void }>) {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(tomorrowLocalDate);
  const [slots, setSlots] = useState<{ id: string; startsAt: string; endsAt: string }[]>([]);
  const [slot, setSlot] = useState("");
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [meetingType, setMeetingType] = useState<"ONLINE" | "IN_PERSON">("ONLINE");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setDoctorsLoading(true);
    getDoctors()
      .then((items) => {
        if (cancelled) return;
        setDoctors(items);
        setDoctorId(items.length ? String(items[0].id) : "");
        setDoctorsError(null);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setDoctors([]);
          setDoctorId("");
          setDoctorsError(reason instanceof Error ? reason.message : "Unable to load clinician profiles.");
        }
      })
      .finally(() => {
        if (!cancelled) setDoctorsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSlots([]);
    setSlot("");
    setAvailabilityError(null);
    if (!doctorId || !date) return;

    setAvailabilityLoading(true);
    getAvailableTimeSlots(Number(doctorId), date)
      .then((available) => {
        if (cancelled) return;
        setSlots(available.map((item) => ({ id: item.id, startsAt: item.startsAt, endsAt: item.endsAt })));
        setSlot(available[0]?.startsAt ?? "");
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setSlots([]);
          setAvailabilityError(reason instanceof Error ? reason.message : "Unable to load this clinician’s schedule.");
        }
      })
      .finally(() => {
        if (!cancelled) setAvailabilityLoading(false);
      });
    return () => { cancelled = true; };
  }, [date, doctorId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!doctorId || !date || !slot || !reason.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      await bookAppointment({
        doctorId: Number(doctorId),
        appointmentDate: date,
        appointmentStart: slot,
        meetingType,
        reason,
      });
      setSuccess(true);
      onBooked?.();
      setReason("");
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Unable to send the appointment request.");
    } finally {
      setSaving(false);
    }
  }

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === doctorId);

  return (
    <Card className="overflow-hidden rounded-3xl border border-border bg-card/90 shadow-sm">
      <CardHeader className="border-b border-border bg-gradient-to-br from-primary/10 via-background to-card pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md"><Stethoscope className="h-5 w-5" /></div>
          <div>
            <CardTitle className="text-base font-bold">Request an appointment</CardTitle>
            <CardDescription className="text-xs">Choose a clinician profile and an available time from their saved schedule.</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-7">
        <div className="mb-5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">
          Velora does not independently verify clinician credentials or provide video-call links. Confirm credentials, visit details, and the appointment status with the clinic before relying on a booking.
        </div>

        {success && (
          <div className="mb-4 flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-medium text-emerald-800 dark:text-emerald-300" role="status">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Appointment request submitted. It is not confirmed until the clinician accepts it.</span>
          </div>
        )}

        {doctorsLoading ? (
          <p className="py-5 text-sm text-muted-foreground" role="status">Loading clinician profiles…</p>
        ) : doctorsError ? (
          <p className="py-5 text-sm text-destructive" role="alert">{doctorsError}</p>
        ) : doctors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center">
            <Hospital className="mx-auto h-8 w-8 text-muted-foreground/60" />
            <h3 className="mt-3 text-sm font-semibold">No approved clinician profiles are available</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">A Velora administrator must review a clinician’s credentials before their profile can accept appointment requests.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="doctor" className="font-semibold">Clinician</Label>
              <select id="doctor" required value={doctorId} onChange={(event) => setDoctorId(event.target.value)} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground">
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name} · {doctor.specialization}{doctor.hospital_name ? ` · ${doctor.hospital_name}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="appointment-date" className="font-semibold">Preferred date</Label>
                <Input id="appointment-date" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} required className="h-10 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="font-semibold">Visit preference</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" aria-pressed={meetingType === "ONLINE"} onClick={() => setMeetingType("ONLINE")} className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${meetingType === "ONLINE" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}><Video className="h-4 w-4" />Online</button>
                  <button type="button" aria-pressed={meetingType === "IN_PERSON"} onClick={() => setMeetingType("IN_PERSON")} className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${meetingType === "IN_PERSON" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}><Hospital className="h-4 w-4" />In person</button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label className="font-semibold">Available times</Label>
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="h-3 w-3" />From the clinician’s saved schedule</span>
              </div>
              {availabilityLoading ? (
                <p className="text-xs text-muted-foreground" role="status">Checking availability…</p>
              ) : availabilityError ? (
                <p className="text-xs text-destructive" role="alert">{availabilityError}</p>
              ) : slots.length ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {slots.map((item) => {
                    const label = item.startsAt.slice(0, 5);
                    return <button key={item.id} type="button" aria-pressed={slot === item.startsAt} onClick={() => setSlot(item.startsAt)} className={`rounded-xl border p-2 text-xs font-semibold ${slot === item.startsAt ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted/40 text-foreground hover:border-primary/40"}`}>{label}</button>;
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">{selectedDoctor ? "No open times for this date. Try another date." : "Select a clinician to view available times."}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reason" className="font-semibold">Reason for visit</Label>
              <Input id="reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Briefly describe what you want to discuss" required className="h-10 text-sm" />
            </div>

            {error && <p role="alert" className="text-xs font-semibold text-destructive">{error}</p>}
            <Button type="submit" disabled={saving || availabilityLoading || !slot || !reason.trim()} className="h-10 w-full rounded-xl text-xs font-semibold">
              {saving ? "Sending request…" : "Send appointment request"}
            </Button>
            <p className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground"><Calendar className="h-3 w-3" />Requests remain pending until accepted by the clinician.</p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
