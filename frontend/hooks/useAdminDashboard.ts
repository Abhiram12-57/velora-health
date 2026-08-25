"use client";
import { getDashboardMetrics } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAdminDashboard() { return useAdminData(getDashboardMetrics, "Unable to load dashboard metrics."); }
