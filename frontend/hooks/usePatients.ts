"use client";
import { getPatients } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function usePatients() { return useAdminData(getPatients, "Unable to load patients."); }
