"use client";
import { getMedicalRecords } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAdminMedicalRecords() { return useAdminData(getMedicalRecords, "Unable to load medical records."); }
