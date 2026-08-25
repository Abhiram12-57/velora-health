"use client";
import { getAnalytics } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAnalytics() { return useAdminData(getAnalytics, "Unable to load analytics."); }
