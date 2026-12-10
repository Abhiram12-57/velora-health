export interface Patient {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodType?: string;
  allergies?: string[];
  emergencyContact?: string;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  status: "completed" | "pending" | "reviewed";
}

export interface Prescription {
  id: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  prescribedOn: string;
  instructions: string;
  status: "active" | "paused" | "completed";
}

export interface MedicalReport {
  id: string;
  reportType: string;
  title: string;
  issuedOn: string;
  summary: string;
  status: "available" | "processing" | "reviewed";
}
