"use client";

import { useState } from "react";
import { uploadDocument, deleteDocument } from "@/lib/api/medical-records";
import type { MedicalDocument } from "@/types/medical-record";

interface UploadProgress {
  fileName: string;
  progress: number;
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
}

export function useDocumentUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);

  const upload = async (
    patientId: number,
    category: string,
    file: File,
    description?: string,
  ): Promise<MedicalDocument | null> => {
    if (!file) {
      return null;
    }

    setUploading(true);
    setUploadProgress({
      fileName: file.name,
      progress: 0,
      status: "pending",
    });

    try {
      setUploadProgress({
        fileName: file.name,
        progress: 50,
        status: "uploading",
      });

      const document = await uploadDocument(patientId, category, file, description);

      setUploadProgress({
        fileName: file.name,
        progress: 100,
        status: "success",
      });

      return document;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      setUploadProgress({
        fileName: file.name,
        progress: 0,
        status: "error",
        error: errorMessage,
      });
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const delete_ = async (documentId: string | number): Promise<boolean> => {
    try {
      await deleteDocument(Number(documentId));
      return true;
    } catch {
      return false;
    }
  };

  const clearProgress = () => {
    setUploadProgress(null);
  };

  return {
    uploading,
    uploadProgress,
    upload,
    delete: delete_,
    clearProgress,
  };
}
