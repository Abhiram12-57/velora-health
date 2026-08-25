"use client";
import { getSystemSettings, updateSystemSettings } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
import type { SystemSetting } from "@/types/admin";
export function useSystemSettings() {
  const state = useAdminData(getSystemSettings, "Unable to load system settings.");
  async function save(settings: SystemSetting[]) { return updateSystemSettings(settings); }
  return { ...state, save };
}
