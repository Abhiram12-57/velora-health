"use client";
import { getAppointments } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAdminAppointments() { return useAdminData(getAppointments, "Unable to load appointments."); }
