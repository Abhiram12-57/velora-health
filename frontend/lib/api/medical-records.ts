import { apiClient } from "./client";
import { API_CONFIG } from "./config";
import { upload } from "./upload";
import type { Diagnosis, LabResult, MedicalDocument, MedicalRecord, Medication } from "@/types/medical-record";

export async function getMedicalRecords(): Promise<MedicalRecord[]> {
  return apiClient.get<MedicalRecord[]>("/medical-records/me");
}

export async function getMedicalRecord(id: string): Promise<MedicalRecord | null> {
  try {
    return await apiClient.get<MedicalRecord>(`/medical-records/${id}`);
  } catch {
    return null;
  }
}

export async function getDiagnoses(): Promise<Diagnosis[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function getMedications(): Promise<Medication[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function getLabResults(): Promise<LabResult[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function getDocuments(): Promise<MedicalDocument[]> {
  return apiClient.get<MedicalDocument[]>("/documents/me");
}

export async function uploadDocument(
  patientId: number,
  category: string,
  file: File,
  description?: string,
): Promise<MedicalDocument> {
  const formData = new FormData();
  formData.append("patient_id", patientId.toString());
  formData.append("document_category", category);
  formData.append("file", file);
  if (description) {
    formData.append("description", description);
  }

  return upload<MedicalDocument>("/documents/upload", formData);
}

export async function deleteDocument(documentId: number): Promise<void> {
  await apiClient.delete<void>(`/documents/${documentId}`);
}

export interface DocumentSummaryResponse {
  summary: string;
}

export async function summarizeDocument(documentId: number): Promise<DocumentSummaryResponse> {
  return apiClient.post<DocumentSummaryResponse, { document_id: number }>(
    "/ai/document-summary",
    { document_id: documentId },
  );
}

export function getDocumentDownloadUrl(documentId: number): string {
  return `${API_CONFIG.baseUrl}/documents/${documentId}/download`;
}
