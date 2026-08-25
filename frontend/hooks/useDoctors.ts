"use client";
import { getDoctors } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useDoctors() { return useAdminData(getDoctors, "Unable to load doctors."); }
