import { APIError, createHttpError } from "@/lib/api";
import { getAccessToken } from "./cookies";
import type { AuthUser } from "./types";

export async function getCurrentUser(): Promise<AuthUser | null> { const token = await getAccessToken(); if (!token) return null; const response = await fetch(`${process.env.BACKEND_API_URL}/auth/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" }); if (response.status === 401) return null; const payload: unknown = await response.json(); if (!response.ok) throw createHttpError(response.status, payload); return payload as AuthUser; }
export function requireAuthenticatedUser(user: AuthUser | null): AuthUser { if (!user) throw new APIError({ code: "AUTHENTICATION_REQUIRED", message: "Authentication is required.", status: 401 }); return user; }
