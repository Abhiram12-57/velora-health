"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bookAppointment, getAvailableTimeSlots, getDoctors, type DoctorOption } from "@/lib/api/appointments";

export function BookingForm({ onBooked }: Readonly<{ onBooked?: () => void }>) {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]); const [doctorId, setDoctorId] = useState(""); const [date, setDate] = useState(""); const [slots, setSlots] = useState<{ id: string; startsAt: string; endsAt: string }[]>([]); const [slot, setSlot] = useState(""); const [reason, setReason] = useState(""); const [error, setError] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  useEffect(() => { getDoctors().then(setDoctors).catch((e: unknown) => setError(e instanceof Error ? e.message : "Unable to load doctors.")); }, []);
  useEffect(() => { if (!doctorId || !date) return; getAvailableTimeSlots(Number(doctorId), date).then(setSlots).catch((e: unknown) => setError(e instanceof Error ? e.message : "Unable to load availability.")); }, [date, doctorId]);
  async function submit() { if (!doctorId || !date || !slot || !reason.trim()) return; setSaving(true); setError(null); try { await bookAppointment({ doctorId: Number(doctorId), appointmentDate: date, appointmentStart: slot, meetingType: "ONLINE", reason }); onBooked?.(); setReason(""); setSlot(""); } catch (e) { setError(e instanceof Error ? e.message : "Unable to book appointment."); } finally { setSaving(false); } }
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>Book an appointment</CardTitle>
        <CardDescription>Select a doctor, a date, and an available appointment time.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="doctor">Doctor</Label><select id="doctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="w-full rounded-md border p-2"><option value="">Select a doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.specialization}{doctor.hospital_name ? ` — ${doctor.hospital_name}` : ""}</option>)}</select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label><Input id="date" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-2"><Label htmlFor="slot">Available time</Label><select id="slot" value={slot} onChange={(e) => setSlot(e.target.value)} disabled={!date || !doctorId} className="w-full rounded-md border p-2"><option value="">{date && doctorId ? "Select a time" : "Select doctor and date first"}</option>{slots.map((item) => <option key={item.id} value={item.startsAt}>{item.startsAt} – {item.endsAt}</option>)}</select>{date && doctorId && slots.length === 0 ? <p className="text-sm text-muted-foreground">No available slots for this date.</p> : null}</div>
        <div className="space-y-2"><Label htmlFor="reason">Reason</Label><Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} required /></div>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Button type="button" onClick={() => void submit()} disabled={saving || !slot || !reason.trim()} className="w-full">{saving ? "Booking…" : "Book appointment"}</Button>
      </CardContent>
    </Card>
  );
}
