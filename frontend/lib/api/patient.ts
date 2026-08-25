import type { MedicalRecord, MedicalReport, Patient, Prescription } from "@/types/patient";

const placeholderPatient: Patient = {
  id: "patient-placeholder",
  fullName: "Patient Placeholder",
  email: "patient@example.com",
  phone: "(555) 010-0000",
  dateOfBirth: "1988-05-14",
  bloodType: "O+",
  allergies: ["Penicillin"],
  emergencyContact: "Care Team",
  createdAt: "2024-01-01",
};

const placeholderRecords: MedicalRecord[] = [];
const placeholderPrescriptions: Prescription[] = [];
const placeholderReports: MedicalReport[] = [];

// TODO: Replace these placeholder implementations with the real BFF endpoints once available.
export async function getPatientProfile(): Promise<Patient> {
  return placeholderPatient;
}

export async function getMedicalRecords(): Promise<MedicalRecord[]> {
  return placeholderRecords;
}

export async function getPrescriptions(): Promise<Prescription[]> {
  return placeholderPrescriptions;
}

export async function getReports(): Promise<MedicalReport[]> {
  return placeholderReports;
}
