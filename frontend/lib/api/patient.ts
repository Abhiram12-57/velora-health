import { APIError } from "./errors";
import { apiClient } from "./client";
import type { MedicalRecord, MedicalReport, Patient, Prescription } from "@/types/patient";

interface BackendPatientResponse {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: string;
  blood_group: string;
  phone: string;
  emergency_contact_name?: string | null;
  allergies?: string | null;
  created_at: string;
}

function mapPatient(res: BackendPatientResponse): Patient {
  return {
    id: String(res.id),
    fullName: `${res.first_name} ${res.last_name}`.trim(),
    email: "",
    phone: res.phone,
    dateOfBirth: String(res.date_of_birth),
    gender: res.gender,
    bloodType: res.blood_group,
    allergies: res.allergies ? res.allergies.split(",").map((s) => s.trim()) : [],
    emergencyContact: res.emergency_contact_name ?? undefined,
    createdAt: res.created_at,
  };
}

export async function getPatientProfile(): Promise<Patient | null> {
  try {
    const result = await apiClient.get<BackendPatientResponse>("/patients/me");
    return mapPatient(result);
  } catch (err) {
    if (err instanceof APIError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function createPatientProfile(data: {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  blood_group: string;
  phone: string;
  emergency_contact_name?: string;
  allergies?: string;
}): Promise<Patient> {
  const result = await apiClient.post<BackendPatientResponse, typeof data>("/patients", data);
  return mapPatient(result);
}

export async function updatePatientProfile(data: Partial<{
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  blood_group: string;
  phone: string;
  emergency_contact_name?: string;
  allergies?: string;
}>): Promise<Patient> {
  const result = await apiClient.put<BackendPatientResponse, typeof data>("/patients/me", data);
  return mapPatient(result);
}

export async function getMedicalRecords(): Promise<MedicalRecord[]> {
  try {
    const raw = await apiClient.get<Array<{ id: number; diagnosis?: string; treatment_plan?: string; notes?: string; created_at?: string }>>("/medical-records/me");
    return raw.map((r) => ({
      id: String(r.id),
      title: r.diagnosis || `Record #${r.id}`,
      category: r.treatment_plan ? "Treatment" : "General",
      date: r.created_at ? String(r.created_at).slice(0, 10) : "",
      summary: r.notes || r.diagnosis || "No summary provided",
      status: "completed",
    }));
  } catch {
    return [];
  }
}

export async function getPrescriptions(): Promise<Prescription[]> {
  try {
    const raw = await apiClient.get<Array<{ id: number; instructions?: string; created_at?: string; items?: Array<{ medicine_name: string; dosage: string; frequency: string }> }>>("/prescriptions/me");
    return raw.map((p) => {
      const firstItem = p.items && p.items[0];
      return {
        id: String(p.id),
        medicationName: firstItem ? firstItem.medicine_name : "Prescription",
        dosage: firstItem ? firstItem.dosage : "",
        frequency: firstItem ? firstItem.frequency : "",
        prescribedOn: p.created_at ? String(p.created_at).slice(0, 10) : "",
        instructions: p.instructions || "",
        status: "active",
      };
    });
  } catch {
    return [];
  }
}

export async function getReports(): Promise<MedicalReport[]> {
  try {
    const raw = await apiClient.get<Array<{ id: number; document_category?: string; original_filename?: string; description?: string; ai_summary?: string; is_ai_processed?: boolean; created_at?: string }>>("/documents/me");
    return raw.map((d) => ({
      id: String(d.id),
      reportType: d.document_category || "Document",
      title: d.original_filename || `Document #${d.id}`,
      issuedOn: d.created_at ? String(d.created_at).slice(0, 10) : "",
      summary: d.ai_summary || d.description || "Uploaded medical document",
      status: d.is_ai_processed ? "reviewed" : "available",
    }));
  } catch {
    return [];
  }
}
