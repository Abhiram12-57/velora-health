import type { Consultation, Doctor, DoctorPatient, DoctorSchedule } from "@/types/doctor";

const placeholderDoctor: Doctor = {
  id: "doctor-placeholder",
  fullName: "Doctor Placeholder",
  specialty: "Internal Medicine",
  email: "doctor@example.com",
  phone: "(555) 010-1234",
  officeLocation: "Wing A",
  availability: "Mon-Fri 08:00-17:00",
  createdAt: "2024-01-01",
};

const placeholderPatients: DoctorPatient[] = [];
const placeholderSchedule: DoctorSchedule[] = [];
const placeholderConsultations: Consultation[] = [];

// TODO: Replace these placeholder implementations with the real BFF endpoints once available.
export async function getDoctorProfile(): Promise<Doctor> {
  return placeholderDoctor;
}

export async function getAssignedPatients(): Promise<DoctorPatient[]> {
  return placeholderPatients;
}

export async function getSchedule(): Promise<DoctorSchedule[]> {
  return placeholderSchedule;
}

export async function getConsultations(): Promise<Consultation[]> {
  return placeholderConsultations;
}
