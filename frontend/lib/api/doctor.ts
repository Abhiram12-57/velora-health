import { apiClient } from "./client";
import type { Consultation, Doctor, DoctorPatient, DoctorSchedule } from "@/types/doctor";

interface BackendDoctor {
  id: number;
  user_id: number;
  specialization: string;
  hospital_name?: string | null;
  consultation_fee?: number | null;
  bio?: string | null;
  available_days?: string | null;
  available_time_start?: string | null;
  available_time_end?: string | null;
  is_active: boolean;
  created_at: string;
}

function mapDoctor(d: BackendDoctor): Doctor {
  return {
    id: String(d.id),
    fullName: `Dr. (${d.specialization})`,
    specialty: d.specialization,
    email: "",
    officeLocation: d.hospital_name || "Main Clinic",
    availability: d.available_days && d.available_time_start && d.available_time_end
      ? `${d.available_days} ${d.available_time_start}-${d.available_time_end}`
      : "Mon-Fri 09:00-17:00",
    createdAt: d.created_at,
  };
}

export async function getDoctorProfile(): Promise<Doctor> {
  const res = await apiClient.get<BackendDoctor>("/doctors/me");
  return mapDoctor(res);
}

export async function createDoctorProfile(data: {
  specialization: string;
  license_number: string;
  experience_years: number;
  consultation_fee: number;
  hospital_name?: string;
  bio?: string;
  available_days?: string;
  available_time_start?: string;
  available_time_end?: string;
}): Promise<Doctor> {
  const res = await apiClient.post<BackendDoctor, typeof data>("/doctors", data);
  return mapDoctor(res);
}

export async function getAssignedPatients(): Promise<DoctorPatient[]> {
  try {
    const appointments = await apiClient.get<Array<{ id: number; patient_id: number; appointment_date: string; status: string }>>("/appointments/me");
    const unique = new Map<number, { id: number; date: string }>();
    for (const appt of appointments) {
      if (!unique.has(appt.patient_id)) {
        unique.set(appt.patient_id, { id: appt.patient_id, date: appt.appointment_date });
      }
    }
    return Array.from(unique.values()).map((p) => ({
      id: String(p.id),
      fullName: `Patient #${p.id}`,
      email: `patient${p.id}@velora.health`,
      status: "stable",
      lastVisit: p.date,
    }));
  } catch {
    return [];
  }
}

export async function getSchedule(): Promise<DoctorSchedule[]> {
  try {
    const doc = await apiClient.get<BackendDoctor>("/doctors/me");
    if (!doc.available_days) return [];
    return doc.available_days.split(",").map((day, idx) => ({
      id: String(idx + 1),
      day: day.trim(),
      timeRange: `${doc.available_time_start || "09:00"} - ${doc.available_time_end || "17:00"}`,
      location: doc.hospital_name || "Main Clinic",
    }));
  } catch {
    return [];
  }
}

export async function getConsultations(): Promise<Consultation[]> {
  try {
    const appointments = await apiClient.get<Array<{ id: number; patient_id: number; appointment_date: string; appointment_start: string; reason: string; status: string }>>("/appointments/me");
    return appointments.map((a) => ({
      id: String(a.id),
      title: a.reason || `Consultation #${a.id}`,
      patientName: `Patient #${a.patient_id}`,
      scheduledFor: `${a.appointment_date} ${a.appointment_start}`,
      summary: a.reason || "Scheduled consultation",
      status: a.status === "COMPLETED" ? "completed" : a.status === "PENDING" ? "pending" : "scheduled",
    }));
  } catch {
    return [];
  }
}
