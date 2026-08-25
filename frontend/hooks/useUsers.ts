"use client";
import { getUsers } from "@/lib/api/admin";
import { useAdminData } from "@/hooks/useAdminData";
export function useUsers() { return useAdminData(getUsers, "Unable to load users."); }
