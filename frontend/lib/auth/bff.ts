import type { AuthUser } from "./types";

export interface BackendTokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isBackendTokenPair(value: unknown): value is BackendTokenPair {
  return isRecord(value) && typeof value.access_token === "string" && typeof value.refresh_token === "string" && typeof value.token_type === "string";
}

export function isAuthUser(value: unknown): value is AuthUser {
  return isRecord(value) && typeof value.id === "number" && typeof value.full_name === "string" && typeof value.email === "string" && (value.role === "ADMIN" || value.role === "DOCTOR" || value.role === "PATIENT") && typeof value.is_active === "boolean" && typeof value.is_verified === "boolean" && typeof value.created_at === "string" && typeof value.updated_at === "string";
}

function backendApiUrl(): string {
  const value = process.env.BACKEND_API_URL;
  if (!value) {
    throw new Error("Missing required environment variable: BACKEND_API_URL");
  }
  const normalized = value.includes("://") ? value : `http://${value}`;
  return new URL(normalized).origin;
}

export async function fetchAuthenticatedUser(accessToken: string): Promise<AuthUser | null> {
  const response = await fetch(`${backendApiUrl()}/auth/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!response.ok) {
    return null;
  }
  const payload: unknown = await response.json();
  return isAuthUser(payload) ? payload : null;
}

export function getBackendApiUrl(): string {
  return backendApiUrl();
}
