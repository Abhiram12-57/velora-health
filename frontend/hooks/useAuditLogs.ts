"use client";
import { getAuditLogs } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAuditLogs() { return useAdminData(getAuditLogs, "Unable to load audit logs."); }
