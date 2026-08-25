"use client";
import { getNotifications } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useAdminNotifications() { return useAdminData(getNotifications, "Unable to load notifications."); }
