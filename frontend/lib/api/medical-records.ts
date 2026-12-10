import { apiClient } from "./client";
import { API_CONFIG } from "./config";
import { upload } from "./upload";
import type { Diagnosis, LabResult, MedicalDocument, MedicalRecord, Medication } from "@/types/medical-record";

export async function getMedicalRecords(): Promise<MedicalRecord[]> {
  try {
    const res = await apiClient.get<MedicalRecord[]>("/medical-records/me");
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function getMedicalRecord(id: string): Promise<MedicalRecord | null> {
  try {
    return await apiClient.get<MedicalRecord>(`/medical-records/${id}`);
  } catch {
    return null;
  }
}

export async function getDiagnoses(): Promise<Diagnosis[]> {
  return [];
}

export async function getMedications(): Promise<Medication[]> {
  return [];
}

export async function getLabResults(): Promise<LabResult[]> {
  return [];
}

export async function getDocuments(): Promise<MedicalDocument[]> {
  try {
    const res = await apiClient.get<MedicalDocument[]>("/documents/me");
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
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

export async function updateDocument(
  documentId: number,
  data: { document_category?: string; description?: string },
): Promise<MedicalDocument> {
  return apiClient.patch<MedicalDocument, { document_category?: string; description?: string }>(
    `/documents/${documentId}`,
    data,
  );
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

export async function askDocumentQuestion(documentId: number, question: string): Promise<DocumentSummaryResponse> {
  return apiClient.post<DocumentSummaryResponse, { document_id: number; question: string }>(
    "/ai/document-question",
    { document_id: documentId, question },
  );
}

export function getDocumentDownloadUrl(documentId: number): string {
  return `${API_CONFIG.baseUrl}/documents/${documentId}/download`;
}
