"use client";

import { useEffect, useState } from "react";
import { getMedicalRecords } from "@/lib/api/medical-records";
import type { MedicalRecord as SharedMedicalRecord } from "@/types/medical-record";
import type { MedicalRecord as PatientMedicalRecord } from "@/types/patient";

export function useMedicalRecords() {
  const [data, setData] = useState<PatientMedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        const records = await getMedicalRecords();
        if (!ignore) {
          const mappedRecords: PatientMedicalRecord[] = records.map((record: SharedMedicalRecord) => ({
            ...record,
            status: record.status === "active" ? "reviewed" : record.status,
          }));
          setData(mappedRecords);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Unable to load medical records.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, []);

  return { data, loading, error };
}
