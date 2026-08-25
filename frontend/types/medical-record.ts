export interface MedicalRecord {
  id: string;
  title: string;
  category: "diagnosis" | "medication" | "lab" | "document";
  date: string;
  summary: string;
  status: "active" | "reviewed" | "pending" | "completed";
  doctorName: string;
  patientName: string;
}

export interface Diagnosis {
  id: string;
  title: string;
  description: string;
  diagnosedOn: string;
  severity: "mild" | "moderate" | "severe";
  status: "active" | "monitoring" | "resolved";
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  prescribedOn: string;
  instructions: string;
  status: "active" | "paused" | "completed";
}

export interface LabResult {
  id: string;
  title: string;
  category: string;
  collectedOn: string;
  result: string;
  referenceRange: string;
  status: "normal" | "reviewed" | "flagged";
}

export interface MedicalDocument {
  id: string;
  patient_id: number;
  doctor_id?: number | null;
  medical_record_id?: number | null;
  filename: string;
  original_filename: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  document_category: string;
  uploaded_by: number;
  upload_date: string;
  description?: string | null;
  is_ai_processed: boolean;
  ai_summary?: string | null;
  created_at: string;
}

export interface RecordTimelineItem {
  id: string;
  title: string;
  date: string;
  description: string;
  type: "record" | "diagnosis" | "medication" | "lab" | "document";
}

export interface MedicalRecordFilter {
  searchTerm: string;
  category: "all" | "diagnosis" | "medication" | "lab" | "document";
  status: "all" | "active" | "reviewed" | "pending" | "completed";
}

export interface MedicalRecordSummary {
  totalRecords: number;
  activeDiagnoses: number;
  activeMedications: number;
  pendingLabResults: number;
  recentDocuments: number;
}
