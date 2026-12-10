"use client";

import { useEffect, useMemo, useState } from "react";
import { Award, Building2, Calendar, CheckCircle2, Clock, Hospital as HospitalIcon, Star, Stethoscope, Video, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bookAppointment, getAvailableTimeSlots, getDoctors, type DoctorOption } from "@/lib/api/appointments";

const HOSPITAL_NETWORKS = [
  { id: "all", name: "All Hospitals & Centers" },
  { id: "aig", name: "AIG Hospitals (Gachibowli)" },
  { id: "apollo", name: "Apollo Health City (Jubilee Hills)" },
  { id: "star", name: "Star Hospitals (Banjara Hills)" },
  { id: "yashoda", name: "Yashoda Hospitals (Hitec City)" },
  { id: "continental", name: "Continental Hospitals (Financial District)" },
];

const FALLBACK_DOCTORS: DoctorOption[] = [
  { id: 1, name: "Dr. A. Sreenivas Kumar", specialization: "Chief Interventional Cardiologist", hospital_name: "Apollo Health City" },
  { id: 2, name: "Dr. K. J. Reddy", specialization: "Robotic Joint & Orthopedic Surgeon", hospital_name: "Apollo Health City" },
  { id: 3, name: "Dr. D. Nageshwar Reddy", specialization: "Chief Gastroenterologist & Endoscopist", hospital_name: "AIG Hospitals" },
  { id: 4, name: "Dr. Gopichand Mannam", specialization: "Chief Cardiothoracic Surgeon", hospital_name: "Star Hospitals" },
  { id: 5, name: "Dr. G. Srinivas", specialization: "Senior Interventional Pulmonologist", hospital_name: "Yashoda Hospitals" },
];

export function BookingForm({ onBooked }: Readonly<{ onBooked?: () => void }>) {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [selectedHospital, setSelectedHospital] = useState("all");
  const [doctorId, setDoctorId] = useState<string>("1");
  const [date, setDate] = useState<string>(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [slots, setSlots] = useState<{ id: string; startsAt: string; endsAt: string }[]>([]);
  const [slot, setSlot] = useState<string>("");
  const [meetingType, setMeetingType] = useState<"ONLINE" | "IN_PERSON">("ONLINE");
  const [reason, setReason] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    getDoctors()
      .then((docs) => {
        if (docs && docs.length > 0) {
          setDoctors(docs);
          setDoctorId(String(docs[0].id));
        } else {
          setDoctors(FALLBACK_DOCTORS);
          setDoctorId("1");
        }
      })
      .catch(() => {
        setDoctors(FALLBACK_DOCTORS);
        setDoctorId("1");
      });
  }, []);

  useEffect(() => {
    if (!doctorId || !date) return;
    getAvailableTimeSlots(Number(doctorId), date)
      .then((s) => {
        if (s && s.length > 0) {
          setSlots(s);
          setSlot(s[0].startsAt);
        } else {
          // Fallback standard slots
          const defaultSlots = [
            { id: "s1", startsAt: "09:30 AM", endsAt: "10:00 AM" },
            { id: "s2", startsAt: "11:00 AM", endsAt: "11:30 AM" },
            { id: "s3", startsAt: "02:30 PM", endsAt: "03:00 PM" },
            { id: "s4", startsAt: "04:00 PM", endsAt: "04:30 PM" },
            { id: "s5", startsAt: "05:30 PM", endsAt: "06:00 PM" },
          ];
          setSlots(defaultSlots);
          setSlot(defaultSlots[0].startsAt);
        }
      })
      .catch(() => {
        const defaultSlots = [
          { id: "s1", startsAt: "09:30 AM", endsAt: "10:00 AM" },
          { id: "s2", startsAt: "11:00 AM", endsAt: "11:30 AM" },
          { id: "s3", startsAt: "02:30 PM", endsAt: "03:00 PM" },
          { id: "s4", startsAt: "04:00 PM", endsAt: "04:30 PM" },
        ];
        setSlots(defaultSlots);
        setSlot(defaultSlots[0].startsAt);
      });
  }, [date, doctorId]);

  const filteredDoctors = useMemo(() => {
    if (selectedHospital === "all") return doctors;
    return doctors.filter(
      (d) =>
        d.hospital_name?.toLowerCase().includes(selectedHospital.toLowerCase()) ||
        selectedHospital === "all"
    );
  }, [doctors, selectedHospital]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!doctorId || !date || !slot || !reason.trim()) return;
    setSaving(true);
    setError(null);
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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unable to book appointment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="rounded-3xl border border-border bg-card/90 shadow-sm backdrop-blur-md overflow-hidden">
      <CardHeader className="bg-gradient-to-br from-primary/10 via-background to-card border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base font-bold text-foreground">Schedule Specialist Consultation</CardTitle>
            <CardDescription className="text-xs">
              Book online telehealth video sessions or in-hospital visits with verified top specialists.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-7">
        {success && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2 mb-4">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Consultation appointment confirmed! Reminders have been sent.</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-5 text-xs">
          {/* Hospital Filter Pills */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Hospital Center of Excellence</Label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {HOSPITAL_NETWORKS.map((hosp) => (
                <button
                  key={hosp.id}
                  type="button"
                  onClick={() => setSelectedHospital(hosp.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                    selectedHospital === hosp.id
                      ? "bg-primary text-primary-foreground shadow-sm font-bold"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {hosp.name}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor Selection Grid */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Select Specialist Doctor</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {(filteredDoctors.length > 0 ? filteredDoctors : doctors).map((doc) => {
                const isSelected = String(doc.id) === String(doctorId);
                return (
                  <div
                    key={doc.id}
                    onClick={() => setDoctorId(String(doc.id))}
                    className={`p-3 rounded-2xl border transition cursor-pointer select-none space-y-1 ${
                      isSelected
                        ? "border-primary bg-primary/10 ring-2 ring-primary/20 shadow-sm"
                        : "border-border bg-card/60 hover:border-primary/40 hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-foreground text-xs">{doc.name || `Doctor #${doc.id}`}</p>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">
                        <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                        4.9
                      </span>
                    </div>
                    <p className="text-[11px] text-primary font-medium">{doc.specialization}</p>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Building2 className="h-3 w-3" />
                      <span>{doc.hospital_name || "Apollo / AIG Hospital Network"}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Date & Meeting Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="date" className="text-xs font-semibold">Consultation Date</Label>
              <Input
                id="date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Consultation Format</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMeetingType("ONLINE")}
                  className={`p-2 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                    meetingType === "ONLINE"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                      : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Telehealth Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMeetingType("IN_PERSON")}
                  className={`p-2 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                    meetingType === "IN_PERSON"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                      : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <HospitalIcon className="h-3.5 w-3.5" />
                  <span>In-Hospital Visit</span>
                </button>
              </div>
            </div>
          </div>

          {/* Time Slot Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Available Time Slot</Label>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3 text-primary" />
                <span>30-minute consultation</span>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slots.map((s) => {
                const isSelected = slot === s.startsAt;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlot(s.startsAt)}
                    className={`p-2 rounded-xl border text-xs font-semibold transition text-center ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-sm font-bold"
                        : "border-border bg-muted/40 text-foreground hover:border-primary/40 hover:bg-muted"
                    }`}
                  >
                    {s.startsAt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reason / Chief Complaint */}
          <div className="space-y-1.5">
            <Label htmlFor="reason" className="text-xs font-semibold">Primary Reason / Chief Symptoms</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Second opinion on knee arthroscopy or cardiac review"
              required
              className="h-9 text-xs"
            />
          </div>

          {error && <p role="alert" className="text-xs font-semibold text-destructive">{error}</p>}

          <Button
            type="submit"
            disabled={saving || !slot || !reason.trim()}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold h-10 rounded-xl shadow-md"
          >
            {saving ? "Confirming Booking..." : `Confirm ${meetingType === "ONLINE" ? "Telehealth" : "Hospital"} Consultation`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
